import { describe, expect, it } from 'vitest'
import { avgMonthlySpend, costaRicaMonth, isCardPaymentMovement, lastEmailMovement, monthlyCharges, monthStats, parseMonth, topExpenses, type MonthMovement, type SpendMovement } from './monthStats'

// 1 nov 2026 00:30 en Costa Rica = 06:30 UTC.
const now = new Date('2026-11-01T06:30:00Z')

const m = (occurredAt: string, amountCents: number, direction: 'in' | 'out',
  description = 'X', currency: 'CRC' | 'USD' = 'CRC', source = 'manual'): MonthMovement =>
  ({ occurredAt, amountCents, direction, description, currency, source })

describe('costaRicaMonth', () => {
  it('el mes empieza y termina a medianoche de Costa Rica (−06:00)', () => {
    expect(costaRicaMonth(now)).toEqual({
      startMs: Date.parse('2026-11-01T00:00:00-06:00'),
      endMs: Date.parse('2026-12-01T00:00:00-06:00'),
    })
  })
  it('a las 23:59 del 31 dic en CR sigue siendo diciembre', () => {
    const { startMs, endMs } = costaRicaMonth(new Date('2027-01-01T05:59:00Z'))
    expect(startMs).toBe(Date.parse('2026-12-01T00:00:00-06:00'))
    expect(endMs).toBe(Date.parse('2027-01-01T00:00:00-06:00'))
  })
})

describe('AC-3: monthStats', () => {
  it('suma solo CRC del mes en curso; neto = ingresos − gastos', () => {
    const movements = [
      m('2026-11-01T00:00:00-06:00', 100_000, 'in'),
      m('2026-11-01T00:10:00-06:00', 30_000, 'out'),
      m('2026-10-31T23:59:00-06:00', 999, 'out'), // mes anterior
      m('2026-11-01T00:10:00-06:00', 500, 'out', 'X', 'USD'), // USD aparte
    ]
    expect(monthStats(movements, now)).toEqual({ incomeCents: 100_000, expenseCents: 30_000, netCents: 70_000 })
  })
  it('sin movimientos del mes: todo en cero', () => {
    expect(monthStats([], now)).toEqual({ incomeCents: 0, expenseCents: 0, netCents: 0 })
  })
})

describe('AC-4: topExpenses', () => {
  it('agrupa gastos CRC del mes por descripción exacta y devuelve los 3 mayores', () => {
    const d = '2026-11-01T00:10:00-06:00'
    const movements = [
      m(d, 1_000, 'out', 'Super'), m(d, 2_500, 'out', 'Super'),
      m(d, 3_000, 'out', 'Gasolina'), m(d, 100, 'out', 'Café'), m(d, 2_000, 'out', 'Farmacia'),
      m(d, 9_999, 'in', 'Salario'), m(d, 9_999, 'out', 'Amazon', 'USD'),
      m('2026-10-15T10:00:00-06:00', 9_999, 'out', 'Viejo'),
      m(d, 50, 'out', 'super'), // descripción distinta: no se agrupa
    ]
    expect(topExpenses(movements, now)).toEqual([
      { description: 'Super', cents: 3_500 },
      { description: 'Gasolina', cents: 3_000 },
      { description: 'Farmacia', cents: 2_000 },
    ])
  })
  it('sin gastos del mes: lista vacía', () => {
    expect(topExpenses([], now)).toEqual([])
  })
})

describe('AC-6: lastEmailMovement', () => {
  it('devuelve la fecha más reciente de un movimiento leído del correo', () => {
    const movements = [
      m('2026-10-30T10:00:00-06:00', 1, 'out', 'X', 'CRC', 'email_regex'),
      m('2026-10-31T10:00:00-06:00', 1, 'out', 'X', 'CRC', 'email_ai'),
      m('2026-11-01T00:10:00-06:00', 1, 'out', 'X', 'CRC', 'manual'),
    ]
    expect(lastEmailMovement(movements)).toBe('2026-10-31T10:00:00-06:00')
  })
  it('sin movimientos de correo: null', () => {
    expect(lastEmailMovement([m('2026-11-01T00:10:00-06:00', 1, 'out')])).toBeNull()
  })
})

describe('SIM-01jm-T03: avgMonthlySpend', () => {
  const at = new Date('2026-11-10T12:00:00-06:00') // promedia ago, sep y oct
  const g = (occurredAt: string, amountCents: number, over: Partial<SpendMovement> = {}): SpendMovement =>
    ({ ...m(occurredAt, amountCents, 'out'), paymentMethod: 'cash', ...over })
  it('promedia los gastos de débito CRC de los meses completos con movimientos', () => {
    expect(avgMonthlySpend([
      g('2026-09-05T10:00:00-06:00', 6_000_000),
      g('2026-10-01T00:00:00-06:00', 4_000_000), // el 1 oct a medianoche CR ya es octubre
      g('2026-10-20T10:00:00-06:00', 2_000_000, { direction: 'in' }), // ingreso: no cuenta, pero el mes sí
    ], at)).toBe(5_000_000)
  })
  it('sin compras con tarjeta (ya van en las cuotas), pagos de tarjeta, USD, ni el mes en curso', () => {
    expect(avgMonthlySpend([
      g('2026-10-05T10:00:00-06:00', 3_000_000),
      g('2026-10-06T10:00:00-06:00', 9_000_000, { paymentMethod: 'credit' }),
      g('2026-10-07T10:00:00-06:00', 9_000_000, { description: 'PAGO TARJETA VISA', source: 'email_regex' }),
      g('2026-10-09T10:00:00-06:00', 9_000_000, { paymentMethod: 'card_payment' }), // TC-11jm
      g('2026-10-08T10:00:00-06:00', 9_000_000, { currency: 'USD' }),
      g('2026-11-02T10:00:00-06:00', 9_000_000),
      g('2026-07-31T10:00:00-06:00', 9_000_000), // antes de los 3 meses
    ], at)).toBe(3_000_000)
  })
  it('sin historial → 0', () => {
    expect(avgMonthlySpend([], at)).toBe(0)
  })
})

describe('MCP-01jm-T01: parseMonth', () => {
  it('"YYYY-MM" válido → fecha dentro de ese mes en hora CR', () => {
    expect(costaRicaMonth(parseMonth('2026-11')!)).toEqual(costaRicaMonth(now))
    expect(costaRicaMonth(parseMonth('2026-12')!).startMs).toBe(Date.parse('2026-12-01T00:00:00-06:00'))
  })
  it('borde CR: el mes cubre del día 1 a medianoche CR hasta el 1 del siguiente', () => {
    const { startMs, endMs } = costaRicaMonth(parseMonth('2027-01')!)
    expect(startMs).toBe(Date.parse('2027-01-01T00:00:00-06:00'))
    expect(endMs).toBe(Date.parse('2027-02-01T00:00:00-06:00'))
  })
  it('mes inválido o texto basura → null', () => {
    for (const bad of ['2026-13', '2026-00', '2026-1', 'noviembre', '', '2026-11-01']) expect(parseMonth(bad)).toBeNull()
  })
})
describe('MOV-03jm-T01 AC-4: el gasto SINPE sigue contando en los gastos del mes', () => {
  it('monthStats lo suma', () => {
    const now = new Date('2026-10-30T12:00:00-06:00')
    const m = { amountCents: 3_500_00, currency: 'CRC' as const, direction: 'out' as const, occurredAt: '2026-10-30T10:05:00-06:00',
      description: 'SINPE', source: 'manual', paymentMethod: 'sinpe' as const }
    expect(monthStats([m], now).expenseCents).toBe(3_500_00)
  })
})

describe('GAS-01jm: monthlyCharges (gastos del mes = lo que se paga ese mes)', () => {
  const buy = (occurredAt: string, amountCents: number, paymentMethod: SpendMovement['paymentMethod'], installments = 1, description = 'X') =>
    ({ ...m(occurredAt, amountCents, 'out', description), paymentMethod, installments })
  const later = new Date('2030-01-01T00:00:00Z') // GAS-02jm: con todas las cuotas ya vencidas
  const expenseIn = (movements: ReturnType<typeof buy>[], month: string) => monthStats(monthlyCharges(movements, later), parseMonth(month)!).expenseCents

  it('AC-1: pantalla ₡194 000 a 12 meses del 27/11 → nov ₡0, dic ₡16 166,74, ene ₡16 166,66', () => {
    const tv = [buy('2026-11-27T15:00:00-06:00', 19_400_000, 'credit', 12, 'Pantalla')]
    expect(expenseIn(tv, '2026-11')).toBe(0)
    expect(expenseIn(tv, '2026-12')).toBe(1_616_674)
    expect(expenseIn(tv, '2027-01')).toBe(1_616_666)
    expect(expenseIn(tv, '2027-11')).toBe(1_616_666)
    expect(expenseIn(tv, '2027-12')).toBe(0)
  })
  it('AC-2: compra en un pago el 6/12 cuenta en dic; el 7/12, en ene', () => {
    expect(expenseIn([buy('2026-12-06T23:00:00-06:00', 1_000_000, 'credit')], '2026-12')).toBe(1_000_000)
    expect(expenseIn([buy('2026-12-07T00:30:00-06:00', 1_000_000, 'credit')], '2026-12')).toBe(0)
    expect(expenseIn([buy('2026-12-07T00:30:00-06:00', 1_000_000, 'credit')], '2027-01')).toBe(1_000_000)
  })
  it('AC-3: efectivo cuenta en su fecha; el pago de la tarjeta no cuenta como gasto', () => {
    const ms = [buy('2026-11-03T10:00:00-06:00', 500_000, 'cash'), { ...buy('2026-11-20T10:00:00-06:00', 1_616_674, 'cash', 1, 'Pago tarjeta BAC'), source: 'email_regex' }]
    expect(expenseIn(ms, '2026-11')).toBe(500_000)
  })
})

describe('TC-11jm-T02: el pago de tarjeta se marca explícito', () => {
  const nov = parseMonth('2026-11')!
  const g = (description: string, amountCents: number, paymentMethod: SpendMovement['paymentMethod'], source = 'manual'): SpendMovement =>
    ({ ...m('2026-11-05T10:00:00-06:00', amountCents, 'out', description, 'CRC', source), paymentMethod })
  const expense = (ms: SpendMovement[]) => monthStats(monthlyCharges(ms, nov), nov).expenseCents
  it('AC-1: gasto manual "Super Visa" en efectivo cuenta en gastos del mes', () => {
    expect(expense([g('Super Visa', 5_000_00, 'cash')])).toBe(5_000_00)
    expect(topExpenses(monthlyCharges([g('Super Visa', 5_000_00, 'cash')], nov), nov)).toEqual([{ description: 'Super Visa', cents: 5_000_00 }])
  })
  it('AC-2: "Pago" con forma "Pago de tarjeta" no cuenta en gastos del mes', () => {
    expect(expense([g('Pago', 50_000_00, 'card_payment')])).toBe(0)
  })
  it('AC-3: correo "PAGO TARJETA BAC" no cuenta (como hoy)', () => {
    expect(expense([g('PAGO TARJETA BAC', 50_000_00, 'cash', 'email_regex')])).toBe(0)
    expect(isCardPaymentMovement(g('PAGO TARJETA BAC', 1, 'cash', 'email_ai'))).toBe(true)
    expect(isCardPaymentMovement(g('PAGO TARJETA BAC', 1, 'cash'))).toBe(false)
  })
})

describe('GAS-02jm: la cuota suma el día que vence', () => {
  const tv = { ...m('2026-11-27T15:00:00-06:00', 19_400_000, 'out', 'Pantalla'), paymentMethod: 'credit' as const, installments: 12 }
  const cash = { ...m('2026-12-04T13:00:00-06:00', 990_000, 'out', 'Almuerzo'), paymentMethod: 'cash' as const }
  const expenseAt = (now: string) => { const at = new Date(now); return monthStats(monthlyCharges([tv, cash], at), at).expenseCents }
  it('AC-1/AC-2: el 19/12 solo cuenta el efectivo; el 20/12 se suma la cuota', () => {
    expect(expenseAt('2026-12-19T23:59:00-06:00')).toBe(990_000)
    expect(expenseAt('2026-12-20T12:00:00-06:00')).toBe(990_000 + 1_616_674)
  })
})