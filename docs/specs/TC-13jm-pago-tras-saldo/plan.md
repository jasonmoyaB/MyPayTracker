# TC-13jm — Plan
## Causa
- `splitCredit` fecha la cuota pagada en su 20; `summarizeFromAccount` descarta lo anterior a `account.asOf`.
- Saldo guardado después del 20 + pago marcado después → la cuota queda antes del ancla y nunca se resta.
## Domain (`src/domain/credit.ts`)
- `accountAfterCardPayment(account, dueAt, crcCents)`: si `dueAt <= asOf`, devuelve el saldo menos la cuota
  con el mismo `asOf`; si no, `null` (no hay nada que ajustar).
- Pura y probada; el ancla se mueve en vez de inventar un movimiento.
## Data (`src/data/settings.ts`)
- `saveCardPaidThrough(dueAt, crcCents)` lee el saldo actual y, con el ajuste, guarda `card_paid_through` y
  `account_balance` en el mismo upsert. `account_balance_at` no cambia (no se pierden correos que llegan tarde).
## UI (`CreditCard.tsx`)
- `CardPaidButton` pasa la cuota CRC de ese 20. Resumen y Recordatorios ya usan este botón.
- El confirm avisa que se marque antes de volver a copiar el saldo del BAC.
## Decisiones
- Sin columna nueva (`card_paid_at`): el ajuste en el momento del clic es exacto y no necesita migración.
## Pruebas
- `credit.test.ts`: AC-1, AC-2, AC-3. `settings.test.ts`: el upsert lleva el saldo ajustado y no `account_balance_at`.
