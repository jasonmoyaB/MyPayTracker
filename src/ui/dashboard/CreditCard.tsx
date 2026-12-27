import { useId, useRef, useState } from 'react'
import { nextCutAt, nextPayDay, type pendingPurchases } from '../../domain/credit'
import { saveCardPaidThrough } from '../../data/settings'
import { deleteTransaction } from '../../data/transactions'
import { formatDay, formatDayYear, formatMoney } from '../format'
import { saveWithToast } from '../toast/saveWithToast'
import { useToast } from '../toast/ToastProvider'
import { DebtForm } from './DebtForm'

type Pending = { crcCents: number; usdCents: number; dueAt: string | null; scheduleCrc: Record<string, number>; scheduleUsd: Record<string, number> }
type Purchase = ReturnType<typeof pendingPurchases>[number]
type Props = {
  pending: Pending; limitCents: number | null; salaryCents: number | null; now: Date; onSaved: () => void
  dueNextCents: number; purchases: Purchase[]
}

// TC-01jm-T05: recuerda corte y pago y dice cuánto queda tras pagar la deuda (solo CRC; USD aparte).
// UX-05jm-T01: fechas en el encabezado, cifras en recuadros y productos en lista, con las clases de los otros cards.
export function CreditCard({ pending, limitCents, salaryCents, now, onSaved, dueNextCents, purchases }: Props) {
  return (
    <section className="card" aria-labelledby="credit-title" style={{ display: 'grid', gap: 12 }}>
      <div className="dashboard-heading">
        <h2 id="credit-title" style={{ margin: 0 }}>Tarjeta de crédito</h2>
        <p className="muted" style={{ margin: 0 }}>
          Corte {formatDay(nextCutAt(now))}{pending.dueAt && ` · Pago ${formatDay(pending.dueAt)}`}
        </p>
      </div>
      <dl className="dashboard-month">
        <div><dt>Deuda total</dt><dd className="amount">{formatMoney(pending.crcCents, 'CRC')}</dd></div>
        {/* TC-05jm-T03: lo que vence el próximo 20, solo CRC. */}
        {pending.crcCents > 0 && <div><dt>Pagas el {formatDay(nextPayDay(now))}</dt><dd className="amount">{formatMoney(dueNextCents, 'CRC')}</dd></div>}
      </dl>
      <CardPaidButton pending={pending} now={now} onSaved={onSaved} />
      {pending.usdCents > 0 && <p className="muted amount" style={{ margin: 0 }}>Deuda en dólares: {formatMoney(pending.usdCents, 'USD')}</p>}
      <LimitLine limitCents={limitCents} hasDebt={pending.crcCents > 0} />
      <SalaryLine scheduleCrc={pending.scheduleCrc} salaryCents={salaryCents} />
      {purchases.length > 0 && <ul className="dashboard-list" aria-label="Productos en deuda">
        {purchases.map((p, i) => <PurchaseRow key={p.id ?? i} purchase={p} onSaved={onSaved} />)}
      </ul>}
      <DebtForm onSaved={onSaved} />
    </section>
  )
}

// TC-10jm-T04: marca pagado el 20 pendiente más temprano (CRC y USD de ese día).
// TC-10jm-T07: solo si ya pasó su corte (dueAt < próximo corte): antes, una compra nueva aún cae en ese pago y quedaría pagada sin pagarla.
export function CardPaidButton({ pending, now, onSaved }: { pending: Pending; now: Date; onSaved: () => void }) {
  const toast = useToast()
  const { dueAt } = pending
  if (dueAt === null || dueAt >= nextCutAt(now)) return null
  async function pay(dueAt: string) {
    // CRC y USD nunca se suman.
    const amount = [[pending.scheduleCrc[dueAt], 'CRC'] as const, [pending.scheduleUsd[dueAt], 'USD'] as const]
      .filter(([cents]) => cents > 0).map(([cents, c]) => formatMoney(cents, c)).join(' y ')
    // TC-13jm-T01: marcar antes de volver a copiar el saldo del BAC; si no, el pago se resta dos veces.
    if (!confirm(`¿Ya pagaste la tarjeta del ${formatDay(dueAt)} (${amount})? Se resta de tu saldo. Márcalo antes de actualizar el saldo de la cuenta. No se puede deshacer.`)) return
    if (await saveWithToast(() => saveCardPaidThrough(dueAt, pending.scheduleCrc[dueAt] ?? 0), toast, 'Pago de la tarjeta registrado')) return
    onSaved()
  }
  return <button type="button" onClick={() => void pay(dueAt)}>Ya pagué</button>
}

// TC-06jm-T02: el fondo oscuro es parte del <dialog>, así que el clic se compara contra su recuadro.
// ponytail: cambiar por closedby="any" cuando Safari lo soporte.
type Rect = { left: number; right: number; top: number; bottom: number }
export const outsideRect = (r: Rect, x: number, y: number) => x < r.left || x > r.right || y < r.top || y > r.bottom

// TC-06jm-T01: <dialog> nativo; Esc, foco atrapado y vuelta del foco al botón los da el navegador.
function PurchaseRow({ purchase: p, onSaved }: { purchase: Purchase; onSaved: () => void }) {
  const { id } = p
  const dialog = useRef<HTMLDialogElement>(null)
  const toast = useToast()
  const [editing, setEditing] = useState(false)
  // TC-07jm-T02: confirm() nativo basta para una deuda agregada por error; borra solo esta compra.
  async function remove(id: string) {
    if (!confirm(`¿Eliminar la deuda "${p.description}"? No se puede deshacer.`)) return
    if (await saveWithToast(() => deleteTransaction(id), toast, 'Deuda eliminada')) return
    dialog.current?.close()
    onSaved()
  }
  const titleId = useId()
  const money = (cents: number) => formatMoney(cents, p.currency)
  return (
    <li>
      <button type="button" className="dashboard-row-button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        <span className="dashboard-text">
          <span>{p.description}</span>
          <span className="muted">{p.count} {p.count === 1 ? 'cuota' : 'cuotas'} · próxima {money(p.nextCents)} el {formatDay(p.nextDueAt)}</span>
        </span>
        <span className="amount">{money(p.remainingCents)}</span>
      </button>
      <dialog ref={dialog} aria-labelledby={titleId} className="dashboard-dialog"
        onClose={() => setEditing(false)}
        onClick={e => { if (e.target === e.currentTarget && outsideRect(e.currentTarget.getBoundingClientRect(), e.clientX, e.clientY)) e.currentTarget.close() }}>
        <h3 id={titleId} style={{ margin: 0 }}>{p.description}</h3>
        <p className="muted" style={{ margin: 0 }}>Comprado el {formatDayYear(p.occurredAt)}</p>
        <p style={{ margin: 0 }}>Falta {money(p.remainingCents)}</p>
        <table>
          <caption className="muted">Cuotas pendientes</caption>
          <thead><tr><th scope="col">Fecha</th><th scope="col">Cuota</th></tr></thead>
          <tbody>{p.dues.map(d => <tr key={d.dueAt}><td>{formatDay(d.dueAt)}</td><td>{money(d.cents)}</td></tr>)}</tbody>
        </table>
        {/* type="button": no envía el form, así que no cierra el dialog antes de confirmar. */}
        {/* UX-07jm-T01: mismo ancho; borrar a la izquierda (lejos del pulgar) y editar, la principal, a la derecha. */}
        <form method="dialog" className="dialog-actions">
          {id && <button type="button" className="status-danger" onClick={() => remove(id)}>Eliminar</button>}
          <button type="submit" className="secondary">Cerrar</button>
          {/* TC-08jm-T02: el formulario es solo CRC, así que solo se editan deudas en colones. */}
          {id && p.currency === 'CRC' && <button type="button" onClick={() => setEditing(!editing)}>{editing ? 'Cancelar' : 'Editar'}</button>}
        </form>
        {editing && id && <DebtForm edit={{ ...p, id }} onSaved={() => { setEditing(false); dialog.current?.close(); onSaved() }} />}
      </dialog>
    </li>
  )
}

function LimitLine({ limitCents, hasDebt }: { limitCents: number | null; hasDebt: boolean }) {
  if (limitCents === null) return null
  if (limitCents >= 0) return <p className="status-success amount" style={{ margin: 0 }}>Puedes gastar {formatMoney(limitCents, 'CRC')}</p>
  // Sin deuda el saldo negativo ya lo avisa BalanceCard.
  if (!hasDebt) return null
  return <p className="status-danger amount" style={{ margin: 0 }}>Al pagar te faltarían {formatMoney(-limitCents, 'CRC')}</p>
}

// TC-02jm-T05: un día de pago futuro que no cabe en el salario de ese mes.
function SalaryLine({ scheduleCrc, salaryCents }: { scheduleCrc: Record<string, number>; salaryCents: number | null }) {
  const [dueAt, cents] = Object.entries(scheduleCrc).reduce((worst, entry) => (entry[1] > worst[1] ? entry : worst), ['', 0])
  if (salaryCents === null || cents <= salaryCents) return null
  return <p className="status-warning amount" style={{ margin: 0 }}>El pago del {formatDay(dueAt)} ({formatMoney(cents, 'CRC')}) supera tu salario</p>
}
