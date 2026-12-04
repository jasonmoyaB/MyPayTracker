# MAIL-04jm — Plan

- **Diagnóstico** (worker Codex, solo lectura): `SINPE_RE` exige "se acreditó" y fecha "Día y hora … p.m."; el
  enviado usa "se aplicó correctamente el dd/mm/aaaa a las HH:MM". `looksLikeMovement` sí ve el monto → aviso.
- **Domain (`src/domain/bankEmail.ts`):** segunda regex `SINPE_SENT_RE` y `parseSinpeSent`; `parseBacSinpe` la
  prueba cuando la del acreditado no calza. Mismo remitente, así que no cambia el mapa `PARSERS`.
  Reutiliza `toCents` y `crIso` (centavos enteros, hora CR).
- **Método de pago:** `ParsedMovement.paymentMethod?: 'sinpe'`, solo en esta rama. La Edge Function lo
  escribe en `payment_method` con fallback 'cash' en todas las filas: un upsert en lote con claves
  distintas por fila mandaría null a una columna not null.
- **Tests:** fixture `bac-sinpe-movil-enviado.txt` (texto ya pasado por `htmlToText`, datos anonimizados);
  caso en `bankEmail.test.ts`; chequeo del insert en `index.test.ts` (ese test lee el código fuente).
- **Recuperación:** sin acción manual; el reintento de 7 días de `unreadIds` (MAIL-03jm) lo re-lee tras el deploy.
- **Invariantes:** centavos enteros, moneda del texto, upsert idempotente por `email_message_id`. Sin esquema.
