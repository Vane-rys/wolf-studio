/**
 * Wolf Studio · Sistema de agendamiento
 * Google Apps Script (V8). Instalación paso a paso en LEEME.md
 *
 * La agenda oficial es el calendario "Wolf Studio · Agenda" de Aldo:
 *  - Un bloque está libre si no se cruza con ningún evento de ese calendario
 *    ni de los calendarios listados en BUSY_CALENDAR_IDS.
 *  - Reservas nuevas: amarillo (pendiente). Confirmadas: verde. Cierres: gris.
 */

const CONFIG = {
  STUDIO_NAME: 'Wolf Studio',
  PHOTOGRAPHER_NAME: 'Aldo',
  PHOTOGRAPHER_EMAIL: '', // vacío = la cuenta de Google que instala el script
  AGENDA_CALENDAR_NAME: 'Wolf Studio · Agenda',
  RECEIPTS_FOLDER_NAME: 'Wolf Studio · Comprobantes',

  // Calendarios que también ocupan bloques. 'primary' = calendario principal de Aldo.
  // Se ignoran los eventos de día completo y los que Aldo rechazó en estos calendarios.
  // Para cerrar un día completo, crea el evento en "Wolf Studio · Agenda".
  BUSY_CALENDAR_IDS: ['primary'],

  DAYS: [5, 6], // 5 = viernes, 6 = sábado
  SLOTS: ['09:00', '10:30', '15:00', '16:30', '18:00'],
  SLOT_MINUTES: 90,
  MIN_HOURS_AHEAD: 72,
  WEEKS_AHEAD: 8, // cuántas semanas hacia adelante se pueden agendar
  DIGEST_WEEKS: 2, // semanas que muestra el correo del lunes
  FIRST_REMINDER_HOURS: 12, // luego cada 24 horas mientras siga pendiente

  SESSION_TYPES: ['Plan Book', 'Plan Grupal', 'Grupal Extendido', 'Experiencia Personalizada (ya cotizada)'],
  MAX_FILE_MB: 5,

  WHATSAPP_URL: 'https://wa.me/56933110987',
  STUDIO_ADDRESS: 'Ortúzar 137, Melipilla',

  // Pega aquí la URL de la aplicación web (termina en /exec) después de implementarla.
  WEBAPP_URL: '',
};

const TZ = 'America/Santiago';
const DAY_NAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MONTH_NAMES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MIME_EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf' };

/* =========================================================================
 * INSTALACIÓN (ejecutar una vez desde el editor)
 * ========================================================================= */

function setup() {
  const props = PropertiesService.getScriptProperties();

  let calId = props.getProperty('AGENDA_CAL_ID');
  if (!calId || !CalendarApp.getCalendarById(calId)) {
    const existing = CalendarApp.getOwnedCalendarsByName(CONFIG.AGENDA_CALENDAR_NAME)[0];
    const cal = existing || CalendarApp.createCalendar(CONFIG.AGENDA_CALENDAR_NAME, { timeZone: TZ });
    calId = cal.getId();
    props.setProperty('AGENDA_CAL_ID', calId);
  }

  let folderId = props.getProperty('DRIVE_FOLDER_ID');
  if (!folderId) {
    const it = DriveApp.getFoldersByName(CONFIG.RECEIPTS_FOLDER_NAME);
    const folder = it.hasNext() ? it.next() : DriveApp.createFolder(CONFIG.RECEIPTS_FOLDER_NAME);
    folderId = folder.getId();
    props.setProperty('DRIVE_FOLDER_ID', folderId);
  }

  if (!props.getProperty('SECRET')) props.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());

  ScriptApp.getProjectTriggers().forEach((t) => {
    if (['checkPending', 'weeklyDigest'].includes(t.getHandlerFunction())) ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('checkPending').timeBased().everyHours(1).create();
  ScriptApp.newTrigger('weeklyDigest').timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(9).inTimezone(TZ).create();

  Logger.log('Listo. Calendario: %s · Carpeta de comprobantes: %s', calId, folderId);
}

/* =========================================================================
 * API PÚBLICA (la usa el sitio)
 * ========================================================================= */

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.action === 'availability') return json_({ ok: true, days: getAvailability_() });
    if (['confirm', 'release', 'close', 'open'].includes(p.action)) return actionPage_(p.action, p.ref || '', p.t || '');
    return json_({ ok: true, service: CONFIG.STUDIO_NAME + ' agenda' });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'Error interno. Inténtalo de nuevo en unos minutos.' });
  }
}

function doPost(e) {
  let data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (_) {
    return json_({ ok: false, code: 'BAD_REQUEST', error: 'Solicitud no válida.' });
  }
  if (data.website) return json_({ ok: true }); // trampa para bots

  const invalid = validate_(data);
  if (invalid) return json_({ ok: false, code: 'INVALID', error: invalid });

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) {
    return json_({ ok: false, code: 'BUSY', error: 'Hay mucha demanda en este momento. Inténtalo de nuevo en un minuto.' });
  }

  let ev, receiptUrl, range;
  try {
    range = slotRange_(data.date, data.slot);
    if (busyIntervals_(range.start, range.end).some((b) => overlaps_(range, b))) {
      return json_({ ok: false, code: 'SLOT_TAKEN', error: 'Ese horario se acaba de ocupar. Elige otro, por favor.' });
    }
    receiptUrl = saveReceipt_(data);
    ev = createBookingEvent_(data, range, receiptUrl);
  } catch (err) {
    console.error(err);
    return json_({ ok: false, code: 'ERROR', error: 'No pudimos registrar tu solicitud. Inténtalo de nuevo o escríbenos por WhatsApp.' });
  } finally {
    lock.releaseLock();
  }

  try {
    mailClientReceived_(data, range);
    mailPhotographerNew_(data, range, receiptUrl, ev.getId());
  } catch (err) {
    console.error('Error enviando correos', err); // la reserva ya quedó creada
  }
  return json_({ ok: true, id: ev.getId() });
}

/* =========================================================================
 * DISPONIBILIDAD
 * ========================================================================= */

function getAvailability_() {
  const minStart = new Date(Date.now() + CONFIG.MIN_HOURS_AHEAD * 36e5);
  const dates = upcomingDates_(CONFIG.WEEKS_AHEAD);
  if (!dates.length) return [];
  const busy = busyIntervals_(dayStart_(dates[0]), dayEnd_(dates[dates.length - 1]));

  return dates.map((date) => ({
    date,
    label: longDate_(date),
    short: shortDate_(date),
    slots: CONFIG.SLOTS.map((s) => {
      const r = slotRange_(date, s);
      return { id: s, label: s + ' a ' + hhmm_(r.end), available: r.start >= minStart && !busy.some((b) => overlaps_(r, b)) };
    }),
  }));
}

function busyIntervals_(from, to) {
  const out = agenda_().getEvents(from, to).map(interval_);
  CONFIG.BUSY_CALENDAR_IDS.forEach((id) => {
    const cal = id === 'primary' ? CalendarApp.getDefaultCalendar() : CalendarApp.getCalendarById(id);
    if (!cal || cal.getId() === agenda_().getId()) return;
    cal.getEvents(from, to).forEach((ev) => {
      if (ev.isAllDayEvent()) return;
      if (ev.getMyStatus() === CalendarApp.GuestStatus.NO) return;
      out.push(interval_(ev));
    });
  });
  return out;
}

/* =========================================================================
 * RESERVAS
 * ========================================================================= */

function validate_(d) {
  const str = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
  if (!str(d.name, 120)) return 'Ingresa tu nombre completo.';
  if (!str(d.wa, 30)) return 'Ingresa tu WhatsApp de contacto.';
  if (!str(d.email, 200) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) return 'Ingresa un correo válido.';
  if (!CONFIG.SESSION_TYPES.includes(d.type)) return 'Elige un tipo de sesión.';
  if (!['si', 'no'].includes(d.shareIG) || !['si', 'no'].includes(d.bts)) return 'Responde las preguntas de consentimiento.';
  if (d.accept !== true || !str(d.signature, 120)) return 'Debes aceptar el contrato y firmar con tu nombre.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date || '') || !CONFIG.SLOTS.includes(d.slot)) return 'Elige una fecha y un horario.';

  const r = slotRange_(d.date, d.slot);
  if (!CONFIG.DAYS.includes(r.start.getDay())) return 'Solo agendamos viernes y sábado.';
  if (r.start < new Date(Date.now() + CONFIG.MIN_HOURS_AHEAD * 36e5)) return 'Se agenda con al menos 72 horas de anticipación.';
  if (r.start > new Date(Date.now() + (CONFIG.WEEKS_AHEAD * 7 + 1) * 864e5)) return 'Esa fecha aún no está disponible.';

  const f = d.file || {};
  if (!MIME_EXT[f.mimeType] || typeof f.data !== 'string' || !f.data) return 'Adjunta tu comprobante en JPG, PNG o PDF.';
  if ((f.data.length * 3) / 4 > CONFIG.MAX_FILE_MB * 1024 * 1024) return 'El comprobante pesa más de ' + CONFIG.MAX_FILE_MB + ' MB.';
  return '';
}

function saveReceipt_(d) {
  const name = d.date + ' ' + d.slot.replace(':', '') + ' ' + d.name.trim() + '.' + MIME_EXT[d.file.mimeType];
  const blob = Utilities.newBlob(Utilities.base64Decode(d.file.data), d.file.mimeType, name);
  return DriveApp.getFolderById(prop_('DRIVE_FOLDER_ID')).createFile(blob).getUrl();
}

function createBookingEvent_(d, r, receiptUrl) {
  const title = 'Sesión ' + CONFIG.STUDIO_NAME + ' · ' + d.type + ' · ' + d.name.trim() + ' (pendiente)';
  const description = [
    'Estado: PENDIENTE DE VALIDACIÓN DEL ABONO',
    '',
    'Cliente: ' + d.name.trim(),
    'WhatsApp: ' + d.wa.trim(),
    'Correo: ' + d.email.trim(),
    'Tipo de sesión: ' + d.type,
    'Objetivo: ' + (d.goal || '').trim(),
    'Publicar fotos en redes: ' + (d.shareIG === 'si' ? 'Sí' : 'No'),
    'Video detrás de cámara: ' + (d.bts === 'si' ? 'Sí' : 'No'),
    'Firma digital: ' + d.signature.trim(),
    '',
    'Comprobante (acceso solo del estudio): ' + receiptUrl,
    'Reprogramaciones solo por WhatsApp: ' + CONFIG.WHATSAPP_URL,
  ].join('\n');

  const ev = agenda_().createEvent(title, r.start, r.end, {
    description,
    location: CONFIG.STUDIO_ADDRESS,
    guests: d.email.trim(),
    sendInvites: true,
  });
  ev.setGuestsCanModify(false);
  ev.setGuestsCanInviteOthers(false);
  ev.setGuestsCanSeeGuests(false);
  ev.setColor(CalendarApp.EventColor.YELLOW);
  ev.setTag('kind', 'booking');
  ev.setTag('status', 'pending');
  ev.setTag('createdAt', new Date().toISOString());
  ev.setTag('name', d.name.trim());
  ev.setTag('email', d.email.trim());
  ev.setTag('wa', d.wa.trim());
  ev.setTag('type', d.type);
  ev.setTag('receipt', receiptUrl);
  return ev;
}

function confirmBooking_(id) {
  const ev = agenda_().getEventById(id);
  if (!ev || ev.getTag('kind') !== 'booking') return 'Esta reserva ya no existe.';
  if (ev.getTag('status') === 'confirmed') return 'Esta reserva ya estaba confirmada.';
  ev.setTitle(ev.getTitle().replace(' (pendiente)', ' (confirmada)'));
  ev.setDescription(ev.getDescription().replace('PENDIENTE DE VALIDACIÓN DEL ABONO', 'CONFIRMADA (abono validado)'));
  ev.setColor(CalendarApp.EventColor.GREEN);
  ev.setTag('status', 'confirmed');
  mailClientConfirmed_(ev);
  return 'Listo. La hora quedó confirmada y le avisamos a ' + ev.getTag('name') + ' por correo.';
}

function releaseBooking_(id) {
  const ev = agenda_().getEventById(id);
  if (!ev || ev.getTag('kind') !== 'booking') return 'Esta reserva ya no existe.';
  const info = { name: ev.getTag('name'), email: ev.getTag('email'), start: ev.getStartTime() };
  ev.deleteEvent();
  mailClientReleased_(info);
  return 'Listo. La hora quedó libre y le avisamos a ' + info.name + ' por correo.';
}

function closeSlot_(ref) {
  const [date, slot] = ref.split('|');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return 'Enlace no válido.';
  const cal = agenda_();

  if (slot === 'all') {
    const evs = cal.getEvents(dayStart_(date), dayEnd_(date));
    if (evs.some((e) => e.getTag('kind') === 'block' && e.isAllDayEvent())) return 'Ese día ya estaba cerrado.';
    const ev = cal.createAllDayEvent('No disponible', dayStart_(date));
    markBlock_(ev);
    const booked = evs.filter((e) => e.getTag('kind') === 'booking').length;
    return 'Listo. Cerraste el ' + longDate_(date) + '.' + (booked ? ' Ojo: ese día tiene ' + booked + ' reserva(s) que siguen vigentes.' : '');
  }

  if (!CONFIG.SLOTS.includes(slot)) return 'Enlace no válido.';
  const r = slotRange_(date, slot);
  const evs = cal.getEvents(r.start, r.end);
  if (evs.some((e) => e.getTag('kind') === 'booking')) return 'Ese bloque ya tiene una reserva. Si necesitas moverla, coordina con el cliente por WhatsApp.';
  if (evs.some((e) => e.getTag('kind') === 'block')) return 'Ese bloque ya estaba cerrado.';
  markBlock_(cal.createEvent('No disponible', r.start, r.end));
  return 'Listo. Cerraste el bloque de las ' + slot + ' del ' + longDate_(date) + '.';
}

function reopen_(id) {
  const ev = agenda_().getEventById(id);
  if (!ev || ev.getTag('kind') !== 'block') return 'Ese cierre ya no existe.';
  ev.deleteEvent();
  return 'Listo. Volviste a abrir ese horario.';
}

function markBlock_(ev) {
  ev.setColor(CalendarApp.EventColor.GRAY);
  ev.setTag('kind', 'block');
}

/* =========================================================================
 * TAREAS AUTOMÁTICAS
 * ========================================================================= */

/** Cada hora: recuerda a Aldo las reservas pendientes (a las 12 h y luego cada 24 h). */
function checkPending() {
  const now = new Date();
  const to = new Date(now.getTime() + (CONFIG.WEEKS_AHEAD * 7 + 2) * 864e5);
  agenda_().getEvents(now, to).forEach((ev) => {
    if (ev.getTag('kind') !== 'booking' || ev.getTag('status') !== 'pending') return;
    const hours = (now - new Date(ev.getTag('createdAt'))) / 36e5;
    if (hours < CONFIG.FIRST_REMINDER_HOURS) return;
    const step = hours < 24 ? CONFIG.FIRST_REMINDER_HOURS : 24 * Math.floor(hours / 24);
    if (step <= Number(ev.getTag('remindedAt') || 0)) return;
    mailPhotographerReminder_(ev, hours);
    ev.setTag('remindedAt', String(step));
  });
}

/** Lunes 9:00: resumen de disponibilidad con botones para cerrar o reabrir. */
function weeklyDigest() {
  const dates = upcomingDates_(CONFIG.DIGEST_WEEKS);
  if (!dates.length) return;
  const from = dayStart_(dates[0]);
  const to = dayEnd_(dates[dates.length - 1]);
  const agendaEvents = agenda_().getEvents(from, to);
  const personal = busyIntervals_(from, to).filter((b) => !agendaEvents.some((e) => +e.getStartTime() === +b.start && +e.getEndTime() === +b.end));
  const minStart = new Date(Date.now() + CONFIG.MIN_HOURS_AHEAD * 36e5);

  const daysHtml = dates.map((date) => {
    const dayBlock = agendaEvents.find((e) => e.getTag('kind') === 'block' && e.isAllDayEvent() && fmt_(e.getAllDayStartDate()) === date);
    let rows;
    if (dayBlock) {
      rows = row_('Todo el día', 'Día cerrado', link_('Reabrir día', actionUrl_('open', dayBlock.getId())));
    } else {
      rows = CONFIG.SLOTS.map((s) => {
        const r = slotRange_(date, s);
        const evs = agendaEvents.filter((e) => overlaps_(r, interval_(e)));
        const booking = evs.find((e) => e.getTag('kind') === 'booking');
        const block = evs.find((e) => e.getTag('kind') === 'block');
        if (booking) return row_(s, 'Reservado · ' + esc_(booking.getTag('name')) + (booking.getTag('status') === 'confirmed' ? ' (confirmada)' : ' (pendiente)'), '');
        if (block) return row_(s, 'Cerrado', link_('Reabrir', actionUrl_('open', block.getId())));
        if (personal.some((b) => overlaps_(r, b))) return row_(s, 'Ocupado en tu calendario personal', '');
        if (r.start < minStart) return row_(s, 'Ya no se puede agendar (menos de 72 h)', '');
        return row_(s, '<b style="color:#2e7d32">Abierto</b>', link_('Cerrar', actionUrl_('close', date + '|' + s)));
      }).join('') + row_('', '', link_('Cerrar día completo', actionUrl_('close', date + '|all')));
    }
    return '<h3 style="margin:24px 0 8px;font-size:16px;text-transform:capitalize">' + longDate_(date) + '</h3><table style="width:100%;border-collapse:collapse;font-size:14px">' + rows + '</table>';
  }).join('');

  sendMail_(photographerEmail_(), 'Tu disponibilidad de las próximas semanas',
    emailHtml_('Disponibilidad de las próximas semanas',
      '<p>Hola ' + CONFIG.PHOTOGRAPHER_NAME + ', estos son tus viernes y sábados. Toca <b>Cerrar</b> en los horarios que no puedas atender.</p>' + daysHtml +
      '<p style="color:#777;font-size:12px;margin-top:24px">También puedes cerrar horarios creando un evento en el calendario "' + CONFIG.AGENDA_CALENDAR_NAME + '". Para reabrir, borra ese evento.</p>'));
}

/* =========================================================================
 * PÁGINAS DE ACCIÓN (links de los correos de Aldo)
 * ========================================================================= */

function actionPage_(action, ref, token) {
  if (!validToken_(action, ref, token)) return page_('Enlace no válido', '<p>Este enlace no es válido o está incompleto.</p>');

  const texts = {
    confirm: ['Confirmar abono', 'Confirmar hora', '#2e7d32'],
    release: ['Liberar hora', 'Liberar hora', '#c0392b'],
    close: ['Cerrar horario', 'Cerrar horario', '#444'],
    open: ['Reabrir horario', 'Reabrir horario', '#444'],
  }[action];

  let detail = '';
  if (action === 'confirm' || action === 'release') {
    const ev = agenda_().getEventById(ref);
    if (!ev) return page_(texts[0], '<p>Esta reserva ya no existe.</p>');
    detail = '<p><b>' + esc_(ev.getTag('name')) + '</b><br>' + esc_(ev.getTag('type')) + '<br>' + longDateTime_(ev.getStartTime()) + '</p>' +
      '<p><a href="' + esc_(ev.getTag('receipt')) + '" target="_blank">Ver comprobante</a></p>' +
      (action === 'confirm'
        ? '<p>Confirma solo si ya verificaste que el abono llegó a tu cuenta. Se le avisará al cliente por correo.</p>'
        : '<p>La hora quedará libre para otras personas y se le avisará al cliente por correo.</p>');
  } else if (action === 'close') {
    const [date, slot] = ref.split('|');
    detail = '<p>' + (slot === 'all' ? 'Día completo' : 'Bloque de las ' + esc_(slot)) + '<br><span style="text-transform:capitalize">' + longDate_(date) + '</span></p>';
  }

  const body = detail +
    '<button id="b" style="background:' + texts[2] + ';color:#fff;border:0;border-radius:999px;padding:14px 22px;font-size:15px;font-weight:600;cursor:pointer;width:100%">' + texts[1] + '</button>' +
    '<p id="msg" style="margin-top:16px"></p>' +
    '<script>document.getElementById("b").onclick=function(){var b=this;b.disabled=true;b.textContent="Procesando...";' +
    'google.script.run.withSuccessHandler(function(m){b.style.display="none";document.getElementById("msg").textContent=m;})' +
    '.withFailureHandler(function(e){b.disabled=false;b.textContent="' + texts[1] + '";document.getElementById("msg").textContent="No se pudo completar: "+e.message;})' +
    '.runAction(' + JSON.stringify(action) + ',' + JSON.stringify(ref) + ',' + JSON.stringify(token) + ');};</script>';
  return page_(texts[0], body);
}

/** Llamada desde las páginas de acción. Protegida con firma. */
function runAction(action, ref, token) {
  if (!validToken_(action, ref, token)) throw new Error('Enlace no válido.');
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    if (action === 'confirm') return confirmBooking_(ref);
    if (action === 'release') return releaseBooking_(ref);
    if (action === 'close') return closeSlot_(ref);
    if (action === 'open') return reopen_(ref);
    throw new Error('Acción desconocida.');
  } finally {
    lock.releaseLock();
  }
}

function page_(title, body) {
  const html = '<div style="font-family:Helvetica,Arial,sans-serif;max-width:420px;margin:40px auto;padding:0 20px;color:#222;line-height:1.5">' +
    '<p style="font-size:12px;letter-spacing:.08em;color:#B84A00;margin:0">' + CONFIG.STUDIO_NAME.toUpperCase() + '</p>' +
    '<h1 style="font-size:24px;margin:6px 0 16px">' + esc_(title) + '</h1>' + body + '</div>';
  return HtmlService.createHtmlOutput(html).setTitle(title).addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* =========================================================================
 * CORREOS
 * ========================================================================= */

function mailClientReceived_(d, r) {
  sendMail_(d.email.trim(), 'Recibimos tu solicitud · ' + longDateTime_(r.start),
    clientEmailHtml_({
      label: 'SOLICITUD DE RESERVA',
      name: firstName_(d.name),
      intro: 'Tu hora <b>quedó reservada</b> mientras validamos tu abono del 50%. Esto puede tardar hasta 24 horas y te escribiremos apenas esté confirmada. Estos son los detalles de tu sesión:',
      start: r.start, end: r.end, type: d.type, phone: d.wa,
      extra: 'El saldo se paga el día de la sesión. También te enviamos una invitación de Google Calendar para que tengas la hora en tu calendario.',
    }));
}

function mailPhotographerNew_(d, r, receiptUrl, eventId) {
  sendMail_(photographerEmail_(), 'Nueva reserva pendiente · ' + d.name.trim() + ' · ' + longDateTime_(r.start),
    emailHtml_('Nueva reserva pendiente',
      '<p>Tienes <b>24 horas</b> para validar el abono. Mientras tanto, el horario queda bloqueado.</p>' +
      summary_([['Cliente', d.name], ['WhatsApp', d.wa], ['Correo', d.email], ['Sesión', d.type], ['Fecha', longDate_(d.date)], ['Horario', d.slot + ' a ' + hhmm_(r.end)],
        ['Objetivo', d.goal || 'Sin detalle'], ['Publicar en redes', d.shareIG === 'si' ? 'Sí' : 'No'], ['Video detrás de cámara', d.bts === 'si' ? 'Sí' : 'No'], ['Firma', d.signature]]),
      [['Ver comprobante', receiptUrl], ['Confirmar abono', actionUrl_('confirm', eventId), '#2e7d32'], ['Liberar hora', actionUrl_('release', eventId), '#c0392b']]));
}

function mailPhotographerReminder_(ev, hours) {
  const late = hours >= 24;
  sendMail_(photographerEmail_(), (late ? 'Plazo vencido: ' : 'Recordatorio: ') + 'reserva sin confirmar · ' + ev.getTag('name'),
    emailHtml_(late ? 'Tienes una reserva sin confirmar' : 'Recuerda validar este abono',
      '<p>Han pasado ' + Math.floor(hours) + ' horas desde que ' + esc_(ev.getTag('name')) + ' envió su comprobante. ' +
      (late ? 'Ya se cumplió el plazo de 24 horas: el cliente está esperando tu respuesta.' : 'Te quedan unas ' + Math.max(0, 24 - Math.floor(hours)) + ' horas del plazo.') + '</p>' +
      summary_([['Sesión', ev.getTag('type')], ['Fecha', longDateTime_(ev.getStartTime())], ['WhatsApp', ev.getTag('wa')]]),
      [['Ver comprobante', ev.getTag('receipt')], ['Confirmar abono', actionUrl_('confirm', ev.getId()), '#2e7d32'], ['Liberar hora', actionUrl_('release', ev.getId()), '#c0392b']]));
}

function mailClientConfirmed_(ev) {
  sendMail_(ev.getTag('email'), 'Tu hora está confirmada · ' + longDateTime_(ev.getStartTime()),
    clientEmailHtml_({
      label: 'CONFIRMACIÓN DE RESERVA',
      name: firstName_(ev.getTag('name')),
      intro: 'Tu reserva ha sido confirmada con éxito. A continuación te dejamos todos los detalles de tu sesión fotográfica:',
      start: ev.getStartTime(), end: ev.getEndTime(), type: ev.getTag('type'), phone: ev.getTag('wa'),
      extra: 'El saldo se paga el día de la sesión. Para reprogramar, escríbenos por WhatsApp con al menos 48 horas de anticipación.',
    }));
}

function mailClientReleased_(info) {
  sendMail_(info.email, 'No pudimos confirmar tu hora · ' + longDateTime_(info.start),
    emailHtml_('No pudimos confirmar tu hora',
      '<p>Hola ' + esc_(firstName_(info.name)) + ', no logramos validar el abono de tu reserva del ' + longDateTime_(info.start) + ', así que la hora quedó liberada.</p>' +
      '<p>Si ya hiciste la transferencia, escríbenos por WhatsApp y lo revisamos contigo.</p>',
      [['Escribir por WhatsApp', CONFIG.WHATSAPP_URL]]));
}

/** Correo al cliente: encabezado oscuro, tarjeta de detalles y aviso importante. */
function clientEmailHtml_(o) {
  const mapsUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(CONFIG.STUDIO_ADDRESS);
  const detail = (icon, k, v) => '<p style="margin:0 0 12px;font-size:15px">' + icon + ' <b>' + k + ':</b> ' + v + '</p>';
  const items = [
    'Se esperará un <b>máximo de 15 minutos</b>. En caso de no llegar dentro de ese tiempo, la sesión será cancelada sin devolución de abono.',
    'Recuerda que puedes asistir solo con <b>1 acompañante</b>.',
  ].map((t) => '<li style="margin:0 0 8px">' + t + '</li>').join('');
  return '<div style="background:#f3f4f6;padding:32px 12px;font-family:Helvetica,Arial,sans-serif">' +
    '<div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden">' +
    '<div style="background:#111827;padding:36px 24px;text-align:center">' +
      '<div style="color:#fff;font-size:28px;font-weight:700;letter-spacing:.14em">' + CONFIG.STUDIO_NAME.toUpperCase() + '</div>' +
      '<div style="color:#d1d5db;font-size:13px;letter-spacing:.12em;margin-top:6px">' + o.label + '</div></div>' +
    '<div style="padding:28px 28px 8px;color:#222;line-height:1.6;font-size:15px">' +
      '<h2 style="margin:0 0 12px;font-size:22px">¡Hola, ' + esc_(o.name) + '! 👋</h2>' +
      '<p style="margin:0 0 20px;color:#444">' + o.intro + '</p>' +
      '<div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;padding:20px 22px;margin-bottom:20px">' +
        detail('📅', 'Fecha', esc_(fullDate_(o.start))) +
        detail('🕒', 'Hora', esc_(hhmm_(o.start)) + ' hrs') +
        detail('🎭', 'Tipo de sesión', esc_(o.type)) +
        detail('📍', 'Dirección', '<a href="' + mapsUrl + '" style="color:#1d4ed8;text-decoration:none">' + esc_(CONFIG.STUDIO_ADDRESS) + '</a>') +
        '<p style="margin:0;font-size:15px">📞 <b>Tu teléfono:</b> ' + esc_(o.phone) + '</p></div>' +
      '<div style="background:#fdf0c8;border-left:4px solid #e59f1b;border-radius:4px;padding:16px 20px;margin-bottom:20px;color:#7a3b0c;font-size:14px">' +
        '<p style="margin:0 0 10px;font-weight:700">⚠️ Información importante:</p><ul style="margin:0;padding-left:20px">' + items + '</ul></div>' +
      (o.extra ? '<p style="color:#555;margin:0 0 16px">' + o.extra + '</p>' : '') +
      '<p style="color:#666;margin:0 0 24px;font-size:14px">Por favor guarda este correo como tu comprobante de reserva. Si tienes alguna duda previa, puedes escribirnos por <a href="' + esc_(CONFIG.WHATSAPP_URL) + '" style="color:#1d4ed8">WhatsApp</a> o responder a este mensaje.</p></div>' +
    '<div style="background:#f9fafb;border-top:1px solid #eee;padding:20px;text-align:center;font-size:13px;color:#6b7280">¡Nos vemos pronto en el estudio!<br><b style="color:#222">Equipo ' + CONFIG.STUDIO_NAME + ' 📸</b></div>' +
    '</div></div>';
}

function fullDate_(d) {
  return DAY_NAMES[Number(Utilities.formatDate(d, TZ, 'u')) % 7] + ', ' + Number(Utilities.formatDate(d, TZ, 'd')) + ' de ' + MONTH_NAMES[Number(Utilities.formatDate(d, TZ, 'M')) - 1] + ' de ' + Utilities.formatDate(d, TZ, 'yyyy');
}

function emailHtml_(title, body, buttons) {
  const btns = (buttons || []).map(([label, url, color]) =>
    '<a href="' + esc_(url) + '" style="display:inline-block;margin:6px 8px 6px 0;padding:12px 20px;border-radius:999px;background:' + (color || '#FF6A00') + ';color:' + (color ? '#fff' : '#17140a') + ';text-decoration:none;font-weight:600;font-size:14px">' + esc_(label) + '</a>').join('');
  return '<div style="font-family:Helvetica,Arial,sans-serif;max-width:560px;margin:0 auto;color:#222;line-height:1.55">' +
    '<p style="font-size:12px;letter-spacing:.08em;color:#B84A00;margin:0">' + CONFIG.STUDIO_NAME.toUpperCase() + '</p>' +
    '<h2 style="margin:6px 0 16px;font-size:22px">' + esc_(title) + '</h2>' + body +
    (btns ? '<div style="margin-top:20px">' + btns + '</div>' : '') + '</div>';
}

function summary_(rows) {
  return '<table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px">' +
    rows.map(([k, v]) => '<tr><td style="padding:6px 12px 6px 0;color:#777;vertical-align:top;white-space:nowrap">' + esc_(k) + '</td><td style="padding:6px 0">' + esc_(v) + '</td></tr>').join('') + '</table>';
}

function row_(a, b, c) {
  return '<tr style="border-bottom:1px solid #eee"><td style="padding:8px 12px 8px 0;width:90px;color:#555">' + a + '</td><td style="padding:8px 0">' + b + '</td><td style="padding:8px 0;text-align:right">' + c + '</td></tr>';
}

function link_(label, url) {
  return '<a href="' + esc_(url) + '" style="color:#B84A00;font-weight:600">' + esc_(label) + '</a>';
}

function sendMail_(to, subject, htmlBody) {
  MailApp.sendEmail({ to, subject, htmlBody, name: CONFIG.STUDIO_NAME, replyTo: photographerEmail_() });
}

/* =========================================================================
 * UTILIDADES
 * ========================================================================= */

function agenda_() {
  return CalendarApp.getCalendarById(prop_('AGENDA_CAL_ID'));
}

function prop_(k) {
  const v = PropertiesService.getScriptProperties().getProperty(k);
  if (!v) throw new Error('Falta ejecutar setup() (' + k + ').');
  return v;
}

function photographerEmail_() {
  return CONFIG.PHOTOGRAPHER_EMAIL || Session.getEffectiveUser().getEmail();
}

function sign_(s) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(s, prop_('SECRET'))).replace(/=+$/, '');
}

function validToken_(action, ref, token) {
  return !!token && token === sign_(action + '|' + ref);
}

function actionUrl_(action, ref) {
  const base = CONFIG.WEBAPP_URL || ScriptApp.getService().getUrl();
  return base + '?action=' + action + '&ref=' + encodeURIComponent(ref) + '&t=' + sign_(action + '|' + ref);
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function upcomingDates_(weeks) {
  const out = [];
  const today = new Date();
  for (let i = 0; i <= weeks * 7; i++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    if (CONFIG.DAYS.includes(d.getDay())) out.push(fmt_(d));
  }
  return out;
}

function slotRange_(date, slot) {
  const [y, m, d] = date.split('-').map(Number);
  const [h, mi] = slot.split(':').map(Number);
  const start = new Date(y, m - 1, d, h, mi);
  return { start, end: new Date(start.getTime() + CONFIG.SLOT_MINUTES * 6e4) };
}

function dayStart_(date) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function dayEnd_(date) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d + 1);
}

function interval_(ev) {
  return ev.isAllDayEvent()
    ? { start: ev.getAllDayStartDate(), end: ev.getAllDayEndDate() }
    : { start: ev.getStartTime(), end: ev.getEndTime() };
}

function overlaps_(a, b) {
  return a.start < b.end && b.start < a.end;
}

function fmt_(d) {
  return Utilities.formatDate(d, TZ, 'yyyy-MM-dd');
}

function hhmm_(d) {
  return Utilities.formatDate(d, TZ, 'HH:mm');
}

function longDate_(date) {
  const d = dayStart_(date);
  return DAY_NAMES[d.getDay()] + ' ' + d.getDate() + ' de ' + MONTH_NAMES[d.getMonth()];
}

function shortDate_(date) {
  const d = dayStart_(date);
  return DAY_NAMES[d.getDay()].slice(0, 3) + ' ' + d.getDate() + ' ' + MONTH_NAMES[d.getMonth()].slice(0, 3);
}

function longDateTime_(d) {
  return longDate_(fmt_(d)) + ', ' + hhmm_(d) + ' h';
}

function firstName_(name) {
  return String(name || '').trim().split(/\s+/)[0];
}

function esc_(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
