# GAS-02jm — Plan
## Domain (`src/domain/monthStats.ts`)
- `monthlyCharges(movements, now)` recibe `now` y descarta las cuotas con `dueAt > now`.
  - Un solo punto: todos los consumidores pasan por ahí, así nadie cuenta cuotas futuras.
  - Los movimientos que no son de tarjeta no cambian (nunca tienen fecha futura).
- `monthStats`, `topExpenses`, `budgetStatus` y `compareMonths` no cambian su lógica: reciben la salida ya filtrada.
## Consumidores (pasan `now`)
- `budget.ts`, `compare.ts`: ya reciben `now`.
- `DashboardView.tsx`: su `now`.
- `TransactionsPanel.tsx`: el `now` de `FilteredList`.
- `supabase/functions/mcp/tools.ts` (`resumen_mes`): la hora real (`new Date()`), no el día 15 del mes pedido,
  para que un mes pasado cuente todas sus cuotas y uno futuro ninguna.
## Decisiones
- El corte es el 20 (`dueAt`), no el "Ya pagué": pura, sin settings, igual en la app, el cron y el MCP.
## Pruebas
- `monthStats.test.ts`: AC-1 (19/12 vs 20/12), AC-2; los tests de GAS-01jm pasan un `now` posterior (AC-3).
