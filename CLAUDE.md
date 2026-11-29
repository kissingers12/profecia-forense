@AGENTS.md

- Responde siempre en español.

# Clase individual — cómo funciona (PRs #31–#38)

## Lista de clases
- `lib/clases.ts` es la ÚNICA lista de clases (id, título, vimeoId, nivel). La usan el dashboard, el admin y los correos. No crear copias: antes había una lista inventada en admin y correos con nombres que no coincidían (p. ej. 201 ≠ "El Secreto de la Meditación 1").
- IDs reales: 101–108 (Básico), 1–4 y 7 (Intermedio), 201–210, 301, 401, 402 (Avanzado). Bundles: 100 → 101–108; 208 → 208+209 (`BUNDLE_IDS` en webhook y grant-class).

## Datos (Supabase)
- `class_purchases(user_email, video_id, UNIQUE(user_email, video_id))`: clases desbloqueadas. Desactivar un usuario NO borra sus filas; ELIMINAR al usuario sí (antes no, y un nuevo registro con el mismo correo heredaba clases viejas). `DELETE /api/admin/grant-class` quita una clase concreta (✕ en el admin).
- `activity_logs` sirve de registro de eventos:
  - `user_name="CLASE_ELEGIDA"`, `action=<videoId>`: clase elegida al registrarse (`/api/auth/register`) o al comprar desde el panel (`/api/payment/class`). Antes no se guardaba si el alumno no pagaba con cripto (p. ej. PayPal).
  - `user_name="PAGO"`, `user_email=<order_id>`: avisos de NOWPayments. En clase individual el order_id es `email:clase:videoId`.
  - `user_name="PAYPAL"`: pulsó pagar con PayPal (no indica clase).
  - `user_name="CORREO"`, `action="bienvenida" | "bienvenida_clase"`: correos de bienvenida enviados.
- `lib/clase-elegida.ts` → `clasesElegidas()`: última clase elegida por email (CLASE_ELEGIDA o PAGO con `:clase:`). Lo usan `/api/admin/users` (campo `claseElegida`) y `/api/admin/payments` (campo `claseId`).

## Acceso y correos
- Pago automático: `app/api/webhooks/nowpayments/route.ts` detecta `:clase:`, hace upsert en `class_purchases`, pone `activated=true` y envía `sendClaseIndividualWelcomeEmail` (lib/emails.ts) SOLO por clases que el usuario no tenía (NOWPayments avisa varias veces del mismo pago).
- Admin manual: `/api/admin/grant-class` asigna clase + activa + envía el correo solo por clases nuevas. Desactivar y reactivar la misma clase no reenvía.
- `/api/admin/activate` (otros planes y "Dar acceso" genérico): no reenvía la bienvenida si ya existe un log CORREO bienvenida/bienvenida_clase; devuelve `yaEnviada`.
- Planes que no son clase individual usan `sendWelcomeEmail` (texto genérico de "contenido futuro"); clase individual NUNCA debe recibir ese correo.

## Panel admin (`app/admin/page.tsx`)
- Clientes: usuario clase_individual pendiente → botón "Activar y asignar clase" (selector SIN preselección: el usuario pidió no preseleccionar) → grant-class. La tarjeta muestra "Eligió: <nombre>".
- Pagos: muestra "Clase: <nombre>". "Dar acceso" para clase individual confirma y asigna la clase conocida; si no se conoce, abre el selector en Clientes.
- Se eliminó el bloque SQL "Reparar base de datos" (la tabla class_purchases ya existe en producción).

## Invitaciones (pestaña "Invitar" del admin)
- `POST /api/admin/invite {email, name?, videoIds[]}`: si no existe, crea usuario `clase_individual` activado con contraseña aleatoria; añade las clases a `class_purchases`; envía `sendInvitationEmail`. Devuelve `link` para copiarlo (WhatsApp).
- Enlace `/invitacion?token=...`: token aleatorio; en `activity_logs` (`user_name="INVITACION"`) se guarda solo su sha256 (`lib/invitacion.ts`). Al usarlo, `action` pasa a `usada:<hash>`; al reinvitar, los anteriores pasan a `anulada:<hash>`.
- `POST /api/auth/invitacion {token, email, password}`: comprueba token+email, guarda la contraseña y devuelve el usuario para iniciar sesión → `/dashboard`.
- Si la persona ya tenía cuenta (y no tiene invitación pendiente) solo se añaden clases y el enlace es `/login`.

## Progreso (pestaña "Progreso" del admin)
- `/api/admin/progress` lista TODOS los usuarios activos (aunque no hayan visto nada) + quien tenga `video_progress`. Para clase_individual devuelve `unlocked` (clases de `class_purchases` con fecha en que la abrió o null).
- `video_progress` se marca al ABRIR una lección en el dashboard (`markWatched`), no al terminar el vídeo.
- Entradas: `/api/auth/me` (lo llama el dashboard al cargar) registra `user_name="VISITA"` como mucho cada 30 min por usuario; también cuentan los logs de login (`action` login/course_access). Las VISITA se excluyen de la pestaña Actividad (`/api/admin/logs`). Solo hay visitas registradas desde el PR que añadió esto; antes solo inicios de sesión con contraseña.

## Límites de formularios (anti-spam del buzón)
- `lib/limite-envios.ts`: cuenta envíos en `activity_logs` (`user_name` FORM_ORACION / FORM_CONTACTO / FORM_SOPORTE, `user_email`=correo) en ventanas móviles; sobrevive a reinicios (lib/rate-limit es solo memoria).
- Contacto (`/api/contact`): SOLO "Oración" y "Otro" tienen límite, contados juntos (FORM_ORACION + FORM_OTRO): 1 por correo cada 15 días y máx. 2 en 30 días, más 3/día por IP (memoria). Al pasarse NO se envía y responde 429 `limite:true` con "El buzón de entrada del destinatario está lleno. No se pueden enviar más mensajes. Inténtalo más tarde." (lo muestra `components/Contact.tsx`). Invitaciones ministeriales, preguntas e inscripciones (FORM_CONTACTO) sin límite por correo, solo 10/día por IP contra bots. Pedido por el dueño el 13-nov-2026 por exceso de correos.
- Pagos/soporte (`/api/support`): 2 cada 7 días y 4 cada 30 días por cuenta → 429 `limite:true`; el dashboard muestra "Ya recibimos tu solicitud" en vez de "problema técnico".
- Los FORM_* no se muestran en la pestaña Actividad.
- Destinos: formulario de contacto (oración, invitaciones ministeriales, otros) → pskissingers@gmail.com; Pagos/soporte → 100x100cristianos@gmail.com.

## Seguridad (auditoría 29-nov-2026)
- Sesión del alumno SIN cookies (el dueño no las quiere): `lib/session.ts` firma un token HMAC {correo, caducidad 60 días}. Login, registro e invitación lo devuelven; el navegador lo guarda en `pf_session.token` y `apiFetch` (lib/auth.ts) lo manda en `Authorization: Bearer`. Las rutas del alumno (me, classes, progress, lessons, download, support, forum/posts, payment/class|renew|verify, change-plan, paypal-intent) sacan el correo con `emailDeSesion(req)`; NUNCA del body/query. Sesiones sin token se borran → /login.
- Clave: `SESSION_SECRET` o derivada de `SUPABASE_SECRET_KEY` (`claveDerivada`). Los enlaces de descarga del libro usan `claveDerivada("pf-download-v1")`.
- Vídeos: los números de Vimeo están SOLO en `lib/videos.ts` (servidor). `/api/lessons` devuelve los permitidos según plan / class_purchases. No volver a poner vimeoId en archivos "use client" ni en `lib/clases.ts`.
- Login y código de recuperación: fallos por cuenta en `activity_logs` (LOGIN_FALLIDO 10/día, RESET_FALLIDO 5/día; al 5.º se anula el código).
- Se borró `/api/activate` (códigos reutilizables). Next 16.4.6 y nodemailer 10 (npm audit limpio).
- Pendiente del dueño: en Vimeo, privacidad de cada vídeo → solo insertable en kissingersaraque.com.

## Pendiente / a tener en cuenta
- Usuarios registrados antes del PR #37 no tienen CLASE_ELEGIDA.
- Correos de clase enviados antes del PR #38 pudieron llevar el nombre de clase equivocado (el vídeo desbloqueado sí era correcto).
- No se ha probado de punta a punta en producción desde el entorno de Claude (la red bloquea kissingersaraque.com); el usuario prueba manualmente.
- Cuenta de prueba del dueño: pskissingers@gmail.com ("Hugo boss"/"Kissingers 12"/"Kissingers Araque"); tenía la 201 heredada de pruebas anteriores.
