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

## Supuestos
- "Set" es la abreviatura de setiembre en CR; "Sep" ya está cubierta por la lista en inglés.
- Los correos de dic que ya quedaron en `unread_bank_emails` no se re-descargan solos: el dev borra esas
  filas a mano en Supabase para que el próximo sync los lea (borrar datos remotos no lo hace la IA).
