# Wolf Studio · Sistema de agendamiento

## Qué hace

1. El sitio muestra solo los viernes y sábados con horas libres (mínimo 72 horas de anticipación).
2. El cliente elige su horario, adjunta el comprobante y envía la solicitud.
3. El horario queda bloqueado al instante y se crea en el calendario **"Wolf Studio · Agenda"** de Aldo, en amarillo. El cliente queda como invitado, así que la sesión le aparece en su Google Calendar.
4. El comprobante se guarda en la carpeta de Drive **"Wolf Studio · Comprobantes"**.
5. Al cliente le llega "Recibimos tu solicitud". A Aldo le llega "Nueva reserva pendiente" con tres botones: **Ver comprobante**, **Confirmar abono** y **Liberar hora**.
6. Si Aldo no responde, recibe recordatorios a las 12 horas y luego cada 24 horas. La hora nunca se libera sola.
7. **Confirmar abono:** el evento pasa a verde y al cliente le llega "Tu hora está confirmada".
8. **Liberar hora:** se borra el evento, el horario vuelve a estar disponible y al cliente le llega un aviso.
9. Cada lunes a las 9:00, Aldo recibe sus próximos viernes y sábados con botones para **Cerrar** o **Reabrir** horarios.

## Archivos

| Archivo | Dónde va |
|---|---|
| `Code.gs` | Proyecto de Google Apps Script (en la cuenta de Aldo) |
| `appsscript.json` | Mismo proyecto de Apps Script |
| `figma-make/Booking.tsx` | Reemplaza `src/Booking.tsx` en Figma Make |
| `figma-make/Done.tsx` | Reemplaza `src/Done.tsx` en Figma Make |

## Instalación (unos 15 minutos, con la cuenta de Google de Aldo)

### 1. Crear el proyecto
1. Entra a **script.google.com** con la cuenta de Aldo y crea un **Nuevo proyecto**. Llámalo "Wolf Studio Agenda".
2. Borra el contenido de `Código.gs` y pega todo `Code.gs`.
3. Ve a **Configuración del proyecto** (ícono de engranaje) y activa **"Mostrar el archivo de manifiesto appsscript.json"**. Vuelve al editor, abre `appsscript.json` y reemplaza su contenido por el de este paquete.
4. Al inicio de `Code.gs`, en `CONFIG`, revisa:
   - `WHATSAPP_URL`: el WhatsApp de Aldo.
   - `STUDIO_ADDRESS`: la dirección que verá el cliente en el calendario y en los correos.
   - `PHOTOGRAPHER_EMAIL`: déjalo vacío para usar la misma cuenta, o pon otro correo donde Aldo quiera recibir los avisos.
   - `BUSY_CALENDAR_IDS`: por defecto lee su calendario principal, así que sus compromisos personales también cierran bloques. Si su trabajo formal está en otro calendario compartido con esta cuenta, agrega su ID.

### 2. Ejecutar la instalación
1. Arriba, en el selector de funciones, elige **`setup`** y presiona **Ejecutar**.
2. Google pedirá permisos (Calendar, Drive, Gmail). Como el script es propio, aparece "Google no verificó esta app": entra a **Configuración avanzada** y luego a **Ir a Wolf Studio Agenda**. Acepta los permisos.
3. Con eso se crean el calendario "Wolf Studio · Agenda", la carpeta de comprobantes y las tareas automáticas (revisión cada hora y correo de los lunes).

### 3. Publicar como aplicación web
1. **Implementar** → **Nueva implementación** → tipo **Aplicación web**.
2. Ejecutar como: **Yo**. Quién tiene acceso: **Cualquier usuario**.
3. Copia la URL que termina en `/exec`.
4. Pega esa URL en `CONFIG.WEBAPP_URL` (en `Code.gs`) y guarda.
5. **Implementar** → **Gestionar implementaciones** → lápiz → Versión: **Nueva versión** → **Implementar**.

> Cada vez que cambies el código, repite el paso 5. Si no, el sitio sigue usando la versión anterior.

### 4. Conectar el sitio en Figma Make
1. Reemplaza `src/Booking.tsx` y `src/Done.tsx` por los de la carpeta `figma-make`.
2. En `Booking.tsx`, pega la URL `/exec` en `AGENDA_API`.
3. En `App.tsx`, `Done` ahora usa `onHome` para "Volver al inicio". No hay que cambiar nada más, porque ya recibe esa función.

### 5. Probar antes de publicar
1. Abre en el navegador `TU_URL/exec?action=availability`. Debería mostrar los viernes y sábados con sus bloques.
2. Haz una reserva de prueba desde el sitio con tu propio correo.
3. Revisa que lleguen los dos correos, que aparezca el evento amarillo y que el comprobante esté en Drive.
4. Prueba **Confirmar abono** (el evento pasa a verde) y, en otra reserva, **Liberar hora**.
5. Para ver el correo del lunes sin esperar, ejecuta `weeklyDigest` desde el editor.

## Uso diario para Aldo

| Quiero... | Cómo |
|---|---|
| Ver mis reservas | Calendario "Wolf Studio · Agenda". Amarillo = pendiente, verde = confirmada, gris = cerrado |
| Confirmar un abono | Botón **Confirmar abono** del correo |
| Rechazar o liberar una hora | Botón **Liberar hora** del correo |
| Cerrar un horario | Botón **Cerrar** en el correo del lunes, o crear un evento "No disponible" en "Wolf Studio · Agenda" |
| Cerrar un día completo | **Cerrar día completo** en el correo del lunes, o crear un evento de todo el día en "Wolf Studio · Agenda" |
| Cerrar una mañana o una tarde | Crear un evento que cubra ese rango (por ejemplo, de 09:00 a 13:00) en "Wolf Studio · Agenda" |
| Reabrir | Botón **Reabrir** del correo del lunes, o borrar el evento de cierre |
| Reprogramar | Coordinar por WhatsApp y mover el evento en el calendario. Google le avisa el cambio al cliente si eliges "Enviar" |

## Notas

- **Eventos de día completo del calendario personal** (cumpleaños, feriados) **no** cierran bloques, para no bloquear días por error. Para cerrar un día entero, usa el calendario "Wolf Studio · Agenda".
- **Límite de correos:** una cuenta Gmail normal envía unos 100 correos al día. Cada reserva usa 2 o 3, así que alcanza de sobra.
- **Doble reserva:** si dos personas envían el mismo horario a la vez, solo entra la primera. A la segunda se le avisa y se le recargan los horarios.
- **Spam:** el formulario tiene una trampa simple para bots. Si llegaran reservas falsas, se puede agregar un captcha.
- **Pagos:** la transferencia no se puede verificar automáticamente. Siempre es Aldo quien confirma revisando su cuenta.
- **Datos de transferencia:** siguen visibles en el formulario porque el cliente debe pagar antes de enviar. Revisa que el correo de pago (`aldo.navarro90@gmail.com`) sea el correcto, porque en el sitio aparece otro correo de contacto.
