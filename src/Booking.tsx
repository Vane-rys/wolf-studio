import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { WA, EMAIL, AGENDA_API, blocks, blockLabel, parseISO, fetchAvailability, sendBooking, waLink, planOptions, type Day } from "./data";
import { Icon, Footer, SubHeader, btnGold, btnStone } from "./ui";

export type Request = { type: string; date: string; slot: string; name: string; email: string; mode: "online" | "whatsapp" };
type Props = { plan?: string; onBack: () => void; onHome: () => void; onDone: (r: Request) => void };
type Errors = Partial<Record<string, string>>;

const field = "w-full rounded-xl border bg-card px-4 py-3 text-sm text-[#F0F0F0] placeholder:text-fog/80 focus:border-gold";
const fieldOk = "border-field";
const fieldBad = "border-error";
const ORDER = ["name", "wa", "email", "type", "date", "slot", "share", "video", "file", "accept", "signature"];
const MAX_MB = 5;
const ONLINE = AGENDA_API !== "";
const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Navegación con flechas dentro de un radiogroup (Inicio y Fin incluidos): mueve el foco y selecciona.
function radioKeys(e: React.KeyboardEvent<HTMLElement>) {
  const keys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"];
  if (!keys.includes(e.key)) return;
  const items = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]:not(:disabled)'));
  const i = items.indexOf(document.activeElement as HTMLButtonElement);
  if (i < 0 || !items.length) return;
  e.preventDefault();
  const n = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1
    : e.key === "ArrowRight" || e.key === "ArrowDown" ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
  items[n].focus();
  items[n].click();
}

const DAYS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const chipLabel = (iso: string) => { const d = parseISO(iso); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; };
const hoursText = (n: number) => (n === 0 ? "Sin horas" : n === 1 ? "1 hora" : `${n} horas`);

const bank: { k: string; v: string; copy?: boolean }[] = [
  { k: "Nombre:", v: "Aldo Rodrigo Navarro Farías" },
  { k: "RUT:", v: "17.399.332-3", copy: true },
  { k: "Banco:", v: "Banco de Chile" },
  { k: "Tipo:", v: "Cuenta Vista" },
  { k: "N° Cuenta:", v: "00-011-75232-15", copy: true },
  { k: "Correo:", v: EMAIL },
];

function Section({ title, aside, children }: { title: string; aside?: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0 space-y-4">
      <legend className="mb-1 flex w-full items-baseline justify-between gap-3 border-b border-line pb-2">
        <span className="font-serif text-xl font-semibold">{title}</span>
        {aside && <span className="text-xs font-medium uppercase tracking-[0.12em] text-fog">{aside}</span>}
      </legend>
      {children}
    </fieldset>
  );
}

function ErrorMsg({ id, msg }: { id: string; msg?: string }) {
  if (!msg) return null;
  return <p id={`e-${id}`} role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs text-error-soft"><span className="mt-px text-error"><Icon name="info" size={14} /></span>{msg}</p>;
}

async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); } catch {
    const t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove();
  }
}
function CopyBtn({ text, label, all, small }: { text: string; label: string; all?: boolean; small?: boolean }) {
  const [ok, setOk] = useState(false);
  const copy = async () => { await copyText(text); setOk(true); setTimeout(() => setOk(false), 1500); };
  return (
    <button type="button" onClick={copy} aria-label={`Copiar ${label}`}
      className={`min-h-11 rounded-full border border-line bg-deep text-xs font-semibold text-stone cursor-pointer transition hover:border-fog ${small ? "shrink-0 px-4" : "w-full px-4 py-2.5"}`}>
      {ok ? (small ? "Copiado" : "Datos copiados") : all ? "Copiar todos los datos" : "Copiar"}
    </button>
  );
}

function BankCard() {
  return (
    <div className="rounded-2xl border border-line bg-deep p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-semibold">Datos de transferencia (50%)</p>
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-stone">NO ES CUENTA RUT</p>
        </div>
        <span className="text-stone"><Icon name="bank" size={20} /></span>
      </div>
      <dl className="mt-4 space-y-2 text-sm tracking-wide">
        {bank.map((b) => (
          <div key={b.k} className="flex items-center justify-between gap-3">
            <div className="min-w-0"><dt className="text-fog">{b.k}</dt><dd className="break-words">{b.v}</dd></div>
            {b.copy && <CopyBtn small text={b.v} label={b.k.replace(":", "")} />}
          </div>
        ))}
      </dl>
      <div className="mt-4"><CopyBtn text={bank.map((b) => `${b.k} ${b.v}`).join("\n")} label="todos los datos" all /></div>
    </div>
  );
}

const notices: ReactNode[] = [
  <>Para reservar se abona el <b>50%</b>. El saldo se paga el día de la sesión.</>,
  <>Valido tu abono en un máximo de 24 horas y te confirmo por correo.</>,
  <>Se agenda con al menos 72 horas de anticipación.</>,
  <>Reprogramaciones solo por WhatsApp.</>,
  <>Menores de edad deben venir con un adulto responsable. Máximo 1 acompañante.</>,
  <>¿Es un evento? <a href={WA} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-white">Cotízalo por WhatsApp</a>.</>,
];

// Lee el comprobante como base64 (sin el prefijo data:...) para enviarlo al sistema de agenda.
const readBase64 = (f: File) => new Promise<string>((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result).split(",")[1] ?? "");
  r.onerror = () => reject(r.error);
  r.readAsDataURL(f);
});

export default function Booking({ plan, onBack, onHome, onDone }: Props) {
  const [v, setV] = useState({ name: "", wa: "", email: "", type: plan ?? "", goal: "", share: "", video: "", signature: "", website: "" });
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [accept, setAccept] = useState(false);
  const [open, setOpen] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [days, setDays] = useState<Day[]>([]);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [showAll, setShowAll] = useState(false);

  const load = useCallback(() => {
    setStatus("loading");
    fetchAvailability().then((d) => { setDays(d); setStatus("ready"); }).catch(() => setStatus("error"));
  }, []);
  useEffect(() => { load(); }, [load]);

  const clear = (k: string) => setErrors((e) => (e[k] ? { ...e, [k]: undefined } : e));
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => { setV((p) => ({ ...p, [k]: e.target.value })); clear(k); };
  const ap = (k: string) => ({ id: `f-${k}`, "aria-invalid": errors[k] ? true : undefined, "aria-describedby": errors[k] ? `e-${k}` : undefined });
  const cls = (k: string) => `${field} ${errors[k] ? fieldBad : fieldOk}`;

  const chosen = days.find((d) => d.date === date);
  const noneFree = status === "ready" && days.every((d) => d.free.length === 0);
  const visibleDays = showAll ? days : days.slice(0, 8);

  function validate(): Errors {
    const e: Errors = {};
    if (!v.name.trim()) e.name = "Escribe tu nombre completo.";
    if (v.wa.replace(/\D/g, "").length < 8) e.wa = "Ingresa un WhatsApp válido, por ejemplo +56 9 8765 4321.";
    if (!/^\S+@\S+\.\S+$/.test(v.email)) e.email = "Ingresa un correo válido, por ejemplo tu.correo@gmail.com.";
    if (!v.type) e.type = "Selecciona un plan.";
    if (!date) e.date = "Elige una fecha.";
    else if (!slot) e.slot = "Elige un horario.";
    if (!v.share) e.share = "Selecciona una opción.";
    if (!v.video) e.video = "Selecciona una opción.";
    if (ONLINE && !file) e.file = "Adjunta tu comprobante de transferencia.";
    if (!accept) e.accept = "Debes aceptar el contrato para continuar.";
    if (!v.signature.trim()) e.signature = "Escribe tu nombre completo como firma.";
    return e;
  }

  function scrollTo(key: string) {
    const el = document.getElementById(`f-${key}`) ?? document.getElementById("f-date");
    el?.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "center" });
    (el as HTMLElement | null)?.focus({ preventScroll: true });
  }

  const typeLabel = () => planOptions.find((o) => o.slug === v.type)?.label ?? v.type;
  const request = (mode: Request["mode"]): Request => ({ type: typeLabel(), date, slot: blockLabel(slot), name: v.name.trim(), email: v.email.trim(), mode });

  async function submit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (sending) return;
    setSendError("");
    const e = validate();
    setErrors(e);
    const first = ORDER.find((k) => e[k]);
    if (first) return scrollTo(first);

    // Sin sistema de agenda conectado: la solicitud se envía por WhatsApp y Aldo confirma la hora.
    if (!ONLINE) {
      const msg = [
        "Hola Wolf Studio, quiero agendar una sesión en estudio.",
        `Nombre: ${v.name.trim()}`, `WhatsApp: ${v.wa.trim()}`, `Correo: ${v.email.trim()}`,
        `Plan: ${typeLabel()}`, `Fecha: ${chipLabel(date)}`, `Horario: ${blockLabel(slot)}`,
        v.goal.trim() ? `Objetivo: ${v.goal.trim()}` : "",
        `Compartir fotos en redes: ${v.share === "si" ? "sí" : "no"}`, `Video detrás de cámara: ${v.video === "si" ? "sí" : "no"}`,
        `Acepto el contrato. Firma: ${v.signature.trim()}`,
        "Te envío el comprobante del abono en este chat.",
      ].filter(Boolean).join("\n");
      window.open(waLink(msg), "_blank", "noopener");
      onDone(request("whatsapp"));
      return;
    }

    setSending(true);
    try {
      const data = await readBase64(file!);
      const r = await sendBooking({
        name: v.name.trim(), wa: v.wa.trim(), email: v.email.trim(), type: typeLabel(), goal: v.goal.trim(),
        date, slot, shareIG: v.share, bts: v.video, accept, signature: v.signature.trim(),
        file: { name: file!.name, mimeType: file!.type, data }, website: v.website,
      });
      if (r.ok) { onDone(request("online")); return; }
      setSending(false);
      if (r.code === "SLOT_TAKEN") {
        setSlot("");
        setErrors({ slot: r.error });
        load();
        return scrollTo("slot");
      }
      setSendError(r.error);
    } catch {
      setSending(false);
      setSendError("No pudimos enviar tu solicitud. Revisa tu conexión e inténtalo de nuevo, o escríbeme por WhatsApp.");
    }
  }

  function pickFile(f?: File) {
    if (!f) return;
    if (!["image/jpeg", "image/png", "application/pdf"].includes(f.type)) { setFile(null); setErrors((p) => ({ ...p, file: "El comprobante debe ser JPG, PNG o PDF." })); return; }
    if (f.size > MAX_MB * 1024 * 1024) { setFile(null); setErrors((p) => ({ ...p, file: `El archivo pesa más de ${MAX_MB} MB. Prueba con una captura de pantalla.` })); return; }
    setFile(f); clear("file");
  }

  return (
    <div>
      <SubHeader onBack={onBack} onHome={onHome} />
      <main className="mx-auto max-w-6xl px-3 py-6 sm:px-5">
        <div className="grid gap-6 rounded-3xl border border-line bg-card p-4 sm:p-8 lg:grid-cols-[0.85fr_1.4fr]">
          <aside className="min-w-0 space-y-5">
            <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.12em] text-fog"><Icon name="cal" size={13} />AGENDAMIENTO ONLINE · SESIONES EN ESTUDIO</p>
            <h1 className="text-3xl leading-tight sm:text-4xl">Agenda tu sesión en estudio</h1>
            <p className="text-sm text-fog">Te doy la bienvenida a Wolf Studio. Gracias por confiar en mí para capturar tu esencia. {ONLINE ? "Completa los pasos y tu hora queda reservada al enviar la solicitud." : "Completa los pasos y envíame tu solicitud por WhatsApp junto con el comprobante para reservar tu hora."}</p>

            {/* Móvil: avisos plegables arriba del formulario */}
            <details className="group rounded-2xl border border-line bg-card lg:hidden">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-5 py-2 text-sm font-semibold text-stone [&::-webkit-details-marker]:hidden">
                <span className="flex items-center gap-2"><Icon name="info" />Avisos importantes</span>
                <span className="transition group-open:rotate-180"><Icon name="chevron" size={16} /></span>
              </summary>
              <ul className="space-y-2 px-5 pb-5 text-sm text-stone">{notices.map((n, i) => <li key={i}>• {n}</li>)}</ul>
            </details>

            {/* Escritorio: panel lateral */}
            <div className="hidden rounded-2xl border border-line bg-card p-5 lg:block">
              <p className="flex items-center gap-2 text-sm font-semibold text-stone"><Icon name="info" />Avisos importantes</p>
              <ul className="mt-3 space-y-2 text-sm text-stone">{notices.map((n, i) => <li key={i}>• {n}</li>)}</ul>
            </div>
            <div className="hidden lg:block"><BankCard /></div>
            <div className="hidden rounded-2xl border border-line bg-ink/50 p-5 lg:block">
              <p className="text-sm text-stone">¿Dudas sobre disponibilidad o sesiones especiales? Escríbeme.</p>
              <div className="mt-3"><a href={WA} target="_blank" rel="noreferrer" className={`${btnStone} !px-4 !py-2 text-xs`}><Icon name="wa" />Hablar por WhatsApp</a></div>
            </div>
          </aside>

          <form onSubmit={submit} noValidate className="min-w-0 space-y-8 rounded-2xl border border-line bg-deep p-5 sm:p-7">
            {/* Trampa para bots: invisible para personas */}
            <input type="text" name="website" value={v.website} onChange={set("website")} tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

            <Section title="1. Tus datos">
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label htmlFor="f-name" className="mb-1.5 block text-xs text-stone">Nombre completo *</label>
                  <input {...ap("name")} value={v.name} onChange={set("name")} autoComplete="name" className={cls("name")} placeholder="Ej. Camila Rojas" /><ErrorMsg id="name" msg={errors.name} /></div>
                <div><label htmlFor="f-wa" className="mb-1.5 block text-xs text-stone">WhatsApp de contacto *</label>
                  <input {...ap("wa")} type="tel" value={v.wa} onChange={set("wa")} autoComplete="tel" className={cls("wa")} placeholder="+56 9 8765 4321" /><ErrorMsg id="wa" msg={errors.wa} /></div>
              </div>
              <div><label htmlFor="f-email" className="mb-1.5 block text-xs text-stone">Correo electrónico *</label>
                <input {...ap("email")} type="email" value={v.email} onChange={set("email")} autoComplete="email" className={cls("email")} placeholder="tu.correo@gmail.com" /><ErrorMsg id="email" msg={errors.email} /></div>
            </Section>

            <Section title="2. Tipo de sesión">
              <div><label htmlFor="f-type" className="mb-1.5 block text-xs text-stone">¿Qué plan quieres reservar? *</label>
                <select {...ap("type")} value={v.type} onChange={set("type")} className={cls("type")}>
                  <option value="">Selecciona un plan</option>
                  {planOptions.map((o) => <option key={o.slug} value={o.slug}>{o.label}</option>)}
                </select><ErrorMsg id="type" msg={errors.type} /></div>
              <div><label htmlFor="f-goal" className="mb-1.5 block text-xs text-stone">Objetivo de tu sesión</label>
                <textarea id="f-goal" rows={3} value={v.goal} onChange={set("goal")} className={`${field} ${fieldOk}`} placeholder="Ej. fotos para mi portafolio, un retrato con estilo cinematográfico, un recuerdo familiar..." /></div>
              <p className="text-xs text-fog">¿Es un evento? No pasa por este formulario: <a href={WA} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-white">cotízalo por WhatsApp</a>.</p>
            </Section>

            <Section title="3. Fecha y horario" aside="Solo viernes y sábado">
              <div>
                <p id="lbl-date" className="mb-2 text-xs text-stone">Elige tu fecha *</p>
                {status === "loading" && (
                  <div role="status" aria-live="polite">
                    <p className="mb-3 text-sm text-fog">Cargando horarios disponibles...</p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-hidden="true">
                      {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-card" />)}
                    </div>
                  </div>
                )}
                {status === "error" && (
                  <div role="alert" className="rounded-xl border border-error/40 bg-error/10 p-4 text-sm text-error-soft">
                    <p className="flex items-start gap-2"><span className="mt-0.5 text-error"><Icon name="info" size={16} /></span>No pude cargar los horarios. Revisa tu conexión e inténtalo de nuevo.</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" onClick={load} className={`${btnGold} !px-5`}>Reintentar</button>
                      <a href={WA} target="_blank" rel="noreferrer" className={`${btnStone} !px-5`}><Icon name="wa" />Escríbeme por WhatsApp</a>
                    </div>
                  </div>
                )}
                {noneFree && (
                  <div className="rounded-xl border border-line bg-card p-4 text-sm text-stone">
                    <p>Por ahora no tengo horas disponibles en las próximas semanas.</p>
                    <a href={WA} target="_blank" rel="noreferrer" className={`${btnStone} mt-3 !px-5`}><Icon name="wa" />Consultar por WhatsApp</a>
                  </div>
                )}
                {status === "ready" && !noneFree && (
                  <div id="f-date" tabIndex={-1} role="radiogroup" onKeyDown={radioKeys} aria-labelledby="lbl-date" aria-describedby={errors.date ? "e-date" : undefined} className="outline-none">
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {visibleDays.map((d) => {
                        const n = d.free.length, sel = d.date === date;
                        const tab = date ? sel : d.date === visibleDays.find((x) => x.free.length > 0)?.date;
                        return (
                          <button type="button" key={d.date} role="radio" aria-checked={sel} tabIndex={tab ? 0 : -1} disabled={n === 0}
                            onClick={() => { setDate(d.date); setSlot(""); clear("date"); clear("slot"); }}
                            className={`min-h-14 rounded-xl border px-3 py-2 text-center transition ${n === 0 ? "cursor-not-allowed border-line bg-transparent text-fog/60" : sel ? "cursor-pointer border-gold bg-gold text-[#1E1E1E]" : "cursor-pointer border-field bg-card text-stone hover:border-fog"}`}>
                            <span className="block text-sm font-semibold">{chipLabel(d.date)}</span>
                            <span className={`block text-xs ${sel ? "" : "text-fog"}`}>{hoursText(n)}</span>
                          </button>
                        );
                      })}
                    </div>
                    {days.length > 8 && (
                      <button type="button" onClick={() => setShowAll(!showAll)} className="mt-3 min-h-11 text-xs font-medium uppercase tracking-[0.12em] text-stone cursor-pointer hover:text-white">{showAll ? "Ver menos fechas" : "Ver más fechas"}</button>
                    )}
                  </div>
                )}
                <ErrorMsg id="date" msg={errors.date} />
              </div>

              <div id="f-slot" tabIndex={-1} className="outline-none">
                {status === "ready" && chosen && (
                  <>
                    <p id="lbl-slot" className="mb-2 text-xs text-stone">Elige tu horario (bloques de 90 minutos) *</p>
                    <div className="flex flex-wrap gap-2" role="radiogroup" onKeyDown={radioKeys} aria-labelledby="lbl-slot" aria-describedby={errors.slot ? "e-slot" : undefined}>
                      {blocks.map((b) => {
                        const free = chosen.free.includes(b), sel = slot === b;
                        const tab = slot ? sel : b === blocks.find((x) => chosen.free.includes(x));
                        return (
                          <button type="button" key={b} role="radio" aria-checked={sel} tabIndex={tab ? 0 : -1} disabled={!free}
                            onClick={() => { setSlot(b); clear("slot"); }}
                            className={`min-h-11 rounded-full border px-4 py-2 text-xs font-medium tracking-wide transition ${!free ? "cursor-not-allowed border-line text-fog/60 line-through" : sel ? "cursor-pointer border-gold bg-gold text-[#1E1E1E]" : "cursor-pointer border-field bg-card text-stone hover:border-fog"}`}>
                            {blockLabel(b)}{!free && <span className="sr-only"> no disponible</span>}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
                <ErrorMsg id="slot" msg={errors.slot} />
              </div>
              <p className="text-xs text-fog">Se agenda con al menos 72 horas de anticipación. Para reprogramar, escríbeme por WhatsApp.</p>
            </Section>

            <Section title="4. Uso de tus fotos">
              <div><label htmlFor="f-share" className="mb-1.5 block text-xs text-stone">¿Deseas que comparta una o dos fotos en mis redes? *</label>
                <select {...ap("share")} value={v.share} onChange={set("share")} className={cls("share")}>
                  <option value="">Selecciona una opción</option>
                  <option value="si">Sí, me gustaría aparecer en el Instagram de Wolf Studio</option>
                  <option value="no">No, prefiero mantenerlas privadas</option>
                </select><ErrorMsg id="share" msg={errors.share} /></div>
              <div><label htmlFor="f-video" className="mb-1.5 block text-xs text-stone">¿Autorizas aparecer en un breve video detrás de cámara durante tu sesión? *</label>
                <select {...ap("video")} value={v.video} onChange={set("video")} className={cls("video")}>
                  <option value="">Selecciona una opción</option>
                  <option value="si">Sí, autorizo que se grabe y publique contenido detrás de cámara</option>
                  <option value="no">No autorizo grabación</option>
                </select><ErrorMsg id="video" msg={errors.video} /></div>
              <p className="text-xs text-fog">Uso exclusivamente promocional para mostrar el trabajo artístico de Wolf Studio; revocable en cualquier momento por correo o WhatsApp.</p>
            </Section>

            <Section title="5. Comprobante de transferencia (abono 50%)">
              <div className="lg:hidden"><BankCard /></div>
              {ONLINE ? (
                <div>
                  <label htmlFor="f-file" className={`flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition hover:border-fog focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-gold ${errors.file ? "border-error" : "border-field"}`}>
                    <span className="text-stone"><Icon name="upload" size={22} /></span>
                    <span className="text-sm font-semibold break-all">{file?.name || "Adjuntar comprobante (JPG, PNG o PDF)"}</span>
                    <span className="text-xs text-fog">{file ? "Toca para cambiar el archivo" : `Máximo ${MAX_MB} MB. Una captura de pantalla sirve.`}</span>
                    <input {...ap("file")} type="file" accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf" className="sr-only" onChange={(e) => pickFile(e.target.files?.[0])} />
                  </label>
                  <ErrorMsg id="file" msg={errors.file} />
                </div>
              ) : (
                <p className="rounded-2xl border border-line bg-card p-5 text-sm text-stone">Al enviar la solicitud se abre WhatsApp con tus datos. Adjunta ahí la captura del comprobante y te confirmo la hora en un máximo de 24 horas.</p>
              )}
            </Section>

            <Section title="6. Contrato">
              <div className="space-y-4 rounded-2xl border border-line bg-card p-5">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                  <h3 className="min-w-0 text-base">Contrato / Consentimiento de sesión fotográfica</h3>
                  <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-11 shrink-0 items-center gap-1 self-start text-left text-xs font-medium uppercase tracking-[0.12em] text-stone cursor-pointer sm:self-auto sm:text-right">
                    Leer términos completos <span className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}><Icon name="chevron" size={12} /></span>
                  </button>
                </div>
                {open && (
                  <ul className="space-y-2 rounded-xl bg-deep p-4 text-xs text-fog">
                    <li>• Las fotografías son obra protegida por la Ley N° 17.336 sobre Propiedad Intelectual; Wolf Studio conserva los derechos de autor.</li>
                    <li>• Para reprogramar se requieren al menos 48 horas de anticipación, solo por WhatsApp.</li>
                    <li>• El abono del 50% es no reembolsable y asegura la reserva de tu hora.</li>
                    <li>• El saldo se cancela el día de la sesión.</li>
                  </ul>
                )}
                <div>
                  <label className="flex min-h-11 items-start gap-3 py-1 text-sm text-stone">
                    <input {...ap("accept")} type="checkbox" checked={accept} onChange={(e) => { setAccept(e.target.checked); clear("accept"); }} className="mt-0.5 size-5 shrink-0 appearance-none rounded border-2 border-field bg-card bg-center bg-no-repeat checked:border-gold checked:bg-gold checked:bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%231E1E1E%22 stroke-width=%223.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22><path d=%22M5 12l5 5L19 7%22/></svg>')]" />
                    Sí, acepto íntegramente los términos del contrato / consentimiento de sesión fotográfica *
                  </label>
                  <ErrorMsg id="accept" msg={errors.accept} />
                </div>
                <div><label htmlFor="f-signature" className="mb-1.5 block text-xs text-stone">Firma digital (escribe tu nombre completo) *</label>
                  <input {...ap("signature")} value={v.signature} onChange={set("signature")} className={`${cls("signature")} !bg-deep font-serif italic`} placeholder="Ej. Camila Rojas Muñoz" /><ErrorMsg id="signature" msg={errors.signature} /></div>
              </div>
            </Section>

            <div>
              {sendError && (
                <div role="alert" className="mb-4 rounded-xl border border-error/40 bg-error/10 p-4 text-sm text-error-soft">
                  <p className="flex items-start gap-2"><span className="mt-0.5 text-error"><Icon name="info" size={16} /></span>{sendError}</p>
                  <a href={WA} target="_blank" rel="noreferrer" className={`${btnStone} mt-3 !px-5`}><Icon name="wa" />Escríbeme por WhatsApp</a>
                </div>
              )}
              <button type="submit" disabled={sending} aria-busy={sending} className={`${btnGold} w-full !py-4 disabled:cursor-not-allowed disabled:opacity-60`}>
                {!sending && <Icon name={ONLINE ? "cal" : "wa"} />}{sending ? "Enviando solicitud..." : ONLINE ? "Enviar solicitud" : "Enviar solicitud por WhatsApp"}
              </button>
              <p className="mt-3 text-center text-xs text-fog">{ONLINE ? "Tu hora queda reservada y te confirmo por correo en un máximo de 24 horas." : "Tu hora se reserva cuando recibo tu comprobante. Te confirmo en un máximo de 24 horas."}</p>
              <p className="mt-2 text-center text-xs text-fog">¿Problemas con el envío? Escríbeme a {EMAIL}</p>
            </div>
          </form>

          <div className="rounded-2xl border border-line bg-ink/50 p-5 lg:hidden">
            <p className="text-sm text-stone">¿Dudas sobre disponibilidad o sesiones especiales? Escríbeme.</p>
            <div className="mt-3"><a href={WA} target="_blank" rel="noreferrer" className={`${btnStone} !px-4 !py-2 text-xs`}><Icon name="wa" />Hablar por WhatsApp</a></div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
