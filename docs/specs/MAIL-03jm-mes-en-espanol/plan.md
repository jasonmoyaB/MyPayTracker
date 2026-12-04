# MAIL-03jm — Plan

- **Dónde:** `parseBacPurchase` en `src/domain/bankEmail.ts`, el único lugar que traduce el mes. La Edge Function
  importa el archivo tal cual, así que el fix le llega sin tocarla (solo re-deploy).
- **Cómo:** una segunda lista de abreviaturas en español junto a la inglesa y una función `monthNumber` que
  prueba ambas. La regex de fecha (`[A-Z][a-z]{2}`) ya acepta las dos.
- **Por qué no un mapa por idioma ni Intl:** dos arrays de 12 bastan; Intl en Deno/Node no garantiza las
  abreviaturas exactas del BAC.
- **Test:** caso en `bankEmail.test.ts` derivado del fixture real de compra, cambiando solo la fecha.
- **Recuperación de los correos de dic ya marcados como ilegibles:** `unreadIds` deja fuera de "conocidos" los
  de los últimos 7 días (por `received_at`), así se re-descargan y, si ahora parsean, entran a `transactions`.
  Si siguen ilegibles, el upsert ignoreDuplicates no re-avisa.
- **Riesgos:** ninguno con invariantes (sin esquema, sin montos nuevos, upsert idempotente por `email_message_id`).
