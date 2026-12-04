# MAIL-04jm — SINPE Móvil enviado

## Objetivo
Un SINPE Móvil que el titular envía (correo de notificaciones@ "realizó una transferencia SINPE Móvil…")
no se registraba y disparaba el aviso "No pude leer un correo del BAC" (caso real: 4 dic 2026, ₡1 000).
Solo se leían los SINPE recibidos ("se acreditó").

## Requisitos
- El SINPE Móvil enviado se registra como gasto, método de pago SINPE, con su concepto y hora.
- Los SINPE recibidos y rechazados se comportan igual que hoy.
- Sin migración: 'sinpe' ya es un método de pago válido (0012).

## Criterios de aceptación
- AC-1: fixture real anonimizado → ₡1 000 (100 000 centavos), CRC, gasto, "SINPE: gato_raso______",
  2026-12-04T17:13:00-06:00, método sinpe. "Dólares" → USD.
- AC-2: el insert de la Edge Function guarda el método del parser, o 'cash' si no trae.
- AC-3: el correo del 4 dic, guardado como ilegible, entra solo tras el deploy (reintento de 7 días, MAIL-03jm).

## Supuestos
- Los SINPE recibidos siguen guardándose como 'cash' (no se cambia lo existente).
- Transferencias enviadas que no son SINPE Móvil: sin muestra real, fuera de alcance.
- Un SINPE se paga en su fecha: no aplica el corte 6 / pago 20 de la tarjeta (constitution §7).
