# MAIL-03jm — Fecha del BAC con mes en español

## Objetivo
Desde el 1 dic 2026 el BAC escribe la fecha de las compras con el mes en español ("Dic 1, 2026, 10:43").
El parser solo conocía las abreviaturas en inglés ("Dec"), así que ninguna compra se registraba
y cada correo disparaba el aviso "No pude leer un correo del BAC".

## Requisitos
- Una compra con el mes en español (Ene, Feb, Mar, Abr, May, Jun, Jul, Ago, Set, Oct, Nov, Dic) se registra.
- Las abreviaturas en inglés se siguen aceptando (correos viejos o un cambio de vuelta).
- Sin cambios de esquema ni de la Edge Function: solo `src/domain/bankEmail.ts`.

## Criterios de aceptación
- AC-1: "Dic 1, 2026, 18:59" → `2026-12-01T18:59:00-06:00`.
- AC-2: "Ene" → mes 1 y "Ago" → mes 8; "Oct 26" sigue dando octubre.
- AC-3: un ilegible de hace menos de 7 días se re-lee en la siguiente corrida, sin volver a avisar.

## Supuestos
- "Set" es la abreviatura de setiembre en CR; "Sep" ya está cubierta por la lista en inglés.
- El dev no tiene acceso al dashboard de Supabase: los correos de dic ya guardados en `unread_bank_emails` se
  recuperan solos porque el sync re-lee los ilegibles de los últimos 7 días (AC-3). Solo hace falta el deploy.
