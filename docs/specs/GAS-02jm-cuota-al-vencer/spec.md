# GAS-02jm — La cuota de tarjeta suma el día que vence, no antes
## Objetivo
Hoy, el 4 de diciembre, "Este mes" ya resta todas las cuotas que vencen el 20 de diciembre (₡104 mil): parece que
gasté más de lo que entró cuando todavía no he pagado nada. Los gastos del mes deben irse sumando día a día.
## Requisitos
- Una cuota de tarjeta cuenta como gasto a partir de su 20 de vencimiento (hora CR), no desde el inicio del mes.
- Efectivo, débito y SINPE siguen contando en su fecha, como hoy.
- Aplica a todo lo que usa la regla de GAS-01jm: "Este mes", "Top gastos", presupuestos, comparación con el mes
  anterior, totales de Movimientos y `resumen_mes` del MCP.
## Restricciones
- Sin migración. Centavos enteros; CRC y USD nunca se suman. Reutiliza `installmentDues`.
## Criterios de aceptación
- AC-1: pantalla a 12 meses del 27/11/2026 → el 19/12 no suma en dic; el 20/12 suma ₡16 166,74.
- AC-2: un gasto en efectivo de hoy cuenta hoy.
- AC-3: un mes ya pasado da la misma cifra que con GAS-01jm.
## Supuestos
- "Pagada" = llegó el 20. No espera al "Ya pagué" (el presupuesto y el MCP no conocen ese ajuste).
- El MCP toma el cambio al volver a desplegarlo (no se despliega aquí).
