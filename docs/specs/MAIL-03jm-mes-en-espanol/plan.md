# MAIL-03jm — Plan

- **Dónde:** `parseBacPurchase` en `src/domain/bankEmail.ts`, el único lugar que traduce el mes. La Edge Function
  importa el archivo tal cual, así que el fix le llega sin tocarla (solo re-deploy).
- **Cómo:** una segunda lista de abreviaturas en español junto a la inglesa y una función `monthNumber` que
  prueba ambas. La regex de fecha (`[A-Z][a-z]{2}`) ya acepta las dos.
- **Por qué no un mapa por idioma ni Intl:** dos arrays de 12 bastan; Intl en Deno/Node no garantiza las
  abreviaturas exactas del BAC.
- **Test:** caso en `bankEmail.test.ts` derivado del fixture real de compra, cambiando solo la fecha.
- **Recuperación de los correos de dic ya marcados como ilegibles:** fuera del código. El sync no re-descarga
  los ids que están en `unread_bank_emails`; tras el deploy el dev borra esas filas y el cron los lee.
- **Riesgos:** ninguno con invariantes (sin esquema, sin montos nuevos, upsert idempotente por `email_message_id`).
