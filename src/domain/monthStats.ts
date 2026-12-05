// MCP-01jm-T01: con extensión; la Edge Function mcp importa este archivo desde Deno.
import { installmentDues, type PaymentMethod } from './credit.ts'
import { CR_OFFSET_MS } from './date.ts'
import { isCardPayment } from './reminder.ts'
import type { SummaryMovement } from './summary.ts'

export type MonthMovement = SummaryMovement & { occurredAt: string; description: string; source: string }
export type SpendMovement = MonthMovement & { paymentMethod: PaymentMethod }
export type MonthStats = { incomeCents: number; expenseCents: number; netCents: number }
export type TopExpense = { description: string; cents: number }

// Inicio (incluido) y fin (excluido) del mes en curso en hora de Costa Rica, en ms epoch.
export function costaRicaMonth(now: Date): { startMs: number; endMs: number } {
  const local = new Date(now.getTime() - CR_OFFSET_MS)
  const y = local.getUTCFullYear()
  const mo = local.getUTCMonth()
  return { startMs: Date.UTC(y, mo, 1) + CR_OFFSET_MS, endMs: Date.UTC(y, mo + 1, 1) + CR_OFFSET_MS }
}

// MCP-01jm-T01: día 15 a mediodía UTC cae en el mismo mes en CR (−06:00); se pasa como `now` a monthStats/topExpenses.
export function parseMonth(month: string): Date | null {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(month)
  return match ? new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 15, 12)) : null
}

function thisMonthCrc<T extends MonthMovement>(movements: T[], now: Date): T[] {
  const { startMs, endMs } = costaRicaMonth(now)
  return movements.filter((m) => {
    const at = Date.parse(m.occurredAt)
    return m.currency === 'CRC' && at >= startMs && at < endMs
  })
}

// Solo colones: USD se muestra aparte sin convertir.
export function monthStats(movements: MonthMovement[], now: Date): MonthStats {
  let incomeCents = 0
  let expenseCents = 0
  for (const m of thisMonthCrc(movements, now)) {
    if (m.direction === 'in') incomeCents += m.amountCents
    else expenseCents += m.amountCents
  }
  return { incomeCents, expenseCents, netCents: incomeCents - expenseCents }
}

// "Comercio" = descripción tal cual (sin agrupar variantes).
export function topExpenses(movements: MonthMovement[], now: Date, n = 3): TopExpense[] {
  const totals = new Map<string, number>()
  for (const m of thisMonthCrc(movements, now)) {
    if (m.direction === 'out') totals.set(m.description, (totals.get(m.description) ?? 0) + m.amountCents)
  }
  return [...totals].map(([description, cents]) => ({ description, cents }))
    .sort((a, b) => b.cents - a.cents).slice(0, n)
}

export function lastEmailMovement(movements: Pick<MonthMovement, 'occurredAt' | 'source'>[]): string | null {
  let latest: string | null = null
  for (const m of movements) {
    if (m.source.startsWith('email_') && (latest === null || Date.parse(m.occurredAt) > Date.parse(latest))) latest = m.occurredAt
  }
  return latest
}

// TC-11jm-T02: el pago de la tarjeta (son las cuotas otra vez). Explícito si es manual; los correos BAC no traen
// forma de pago, así que ahí sigue el regex. Un gasto manual que dice "visa" cuenta.
export function isCardPaymentMovement(m: Pick<SpendMovement, 'paymentMethod' | 'source' | 'description'>): boolean {
  return m.paymentMethod === 'card_payment' || (m.source.startsWith('email_') && isCardPayment(m.description))
}

// Gasto "de bolsillo": sin compras con tarjeta (ya restan como cuotas) ni pagos de tarjeta (serían esas mismas cuotas).
const isTypicalSpend = (m: SpendMovement) => m.direction === 'out' && m.paymentMethod !== 'credit' && !isCardPaymentMovement(m)

// PROY-01jm-T01: lo ya gastado este mes CR con el mismo filtro que avgMonthlySpend.
export function spentThisMonth(movements: SpendMovement[], now: Date): number {
  return thisMonthCrc(movements, now).filter(isTypicalSpend).reduce((sum, m) => sum + m.amountCents, 0)
}

// SIM-01jm-T03: gasto típico del mes para "¿Puedo comprar esto?". Sin compras con tarjeta (ya restan como cuotas)
// ni pagos de tarjeta (serían esas mismas cuotas otra vez). Divide solo entre meses con movimientos: con menos
// de 3 meses de historial no subestima.
// ponytail: promedio simple de 3 meses; mediana o más meses si un gasto raro lo infla.
export function avgMonthlySpend(movements: SpendMovement[], now: Date): number {
  const { startMs: endMs } = costaRicaMonth(now)
  const local = new Date(now.getTime() - CR_OFFSET_MS)
  const startMs = Date.UTC(local.getUTCFullYear(), local.getUTCMonth() - 3, 1) + CR_OFFSET_MS
  const months = new Set<number>()
  let cents = 0
  for (const m of movements) {
    const at = Date.parse(m.occurredAt)
    if (m.currency !== 'CRC' || at < startMs || at >= endMs) continue
    months.add(new Date(at - CR_OFFSET_MS).getUTCMonth())
    if (isTypicalSpend(m)) cents += m.amountCents
  }
  return months.size ? Math.round(cents / months.size) : 0
}

// GAS-01jm-T01: el gasto del mes es lo que se paga ese mes. Una compra con tarjeta cuenta como sus cuotas, cada una
// en el 20 en que vence (corte el 6: creditDueAt); el pago de la tarjeta sale porque serían esas mismas cuotas otra vez.
// GAS-02jm-T01: la cuota aún no vencida (dueAt > now) no suma: los gastos del mes crecen día a día.
export function monthlyCharges<T extends SpendMovement & { installments?: number }>(movements: T[], now: Date): T[] {
  return movements.flatMap((m) => {
    if (m.paymentMethod === 'credit') {
      return installmentDues(m.occurredAt, m.amountCents, m.installments ?? 1)
        .filter((d) => Date.parse(d.dueAt) <= now.getTime())
        .map((d) => ({ ...m, amountCents: d.cents, occurredAt: d.dueAt }))
    }
    return m.direction === 'out' && isCardPaymentMovement(m) ? [] : [m]
  })
}
