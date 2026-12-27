# TC-13jm — "Ya pagué" no baja el saldo si el saldo de cuenta se guardó después del 20
## Objetivo
Tenía ₡170 mil, pagué ₡120 mil de la tarjeta y toqué "Ya pagué": el saldo siguió en ₡170 mil. El pago marcado
tiene que bajar el saldo disponible siempre, sin importar cuándo actualicé el saldo de la cuenta.
## Requisitos
- Al marcar "Ya pagué", la cuota CRC de ese 20 se resta del saldo una sola vez.
- Vale desde el Resumen y desde Recordatorios (mismo botón).
- Si el saldo de cuenta es anterior al 20, todo sigue como hoy (la cuota ya se resta por fecha).
## Restricciones
- Sin migración. Centavos enteros; solo CRC (USD no entra al saldo).
- Una sola escritura: marca y saldo se guardan juntos.
## Criterios de aceptación
- AC-1: saldo ₡170 000 guardado el 22/12, cuota ₡120 000 del 20/12, "Ya pagué" el 27/12 → saldo ₡50 000.
- AC-2: saldo guardado el 15/12 (antes del 20) → el saldo guardado no cambia; la cuota la resta la fecha.
- AC-3: sin saldo de cuenta (solo salario) → no se toca nada más que la marca.
## Supuestos
- Si el saldo de cuenta se guardó después de pagar, el pago ya estaba dentro: hay que marcar "Ya pagué" antes de
  volver a copiar el saldo del BAC (se avisa en el diálogo).
- Los datos ya marcados antes del arreglo no se recalculan: se corrigen copiando el saldo real del BAC.
