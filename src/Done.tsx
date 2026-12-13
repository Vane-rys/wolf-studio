import type { Request } from "./Booking";
import { waLink } from "./data";
import { Icon, Footer, SubHeader, btnGold, btnDark } from "./ui";

export default function Done({ r, onBack, onHome }: { r: Request; onBack: () => void; onHome: () => void }) {
  const d = new Date(r.date + "T12:00:00");
  const long = d.toLocaleDateString("es-CL", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const first = r.name.split(/\s+/)[0];
  const online = r.mode === "online";
  const steps: [string, string][] = online
    ? [
        ["Reviso tu abono", "Lo valido en un máximo de 24 horas."],
        ["Te confirmo por correo", `Te escribo a ${r.email}.`],
        ["Revisa tu Google Calendar", "Te llegó una invitación con la sesión."],
      ]
    : [
        ["Envía el mensaje de WhatsApp", "Se abrió con tus datos. Si no lo ves, usa el botón de abajo."],
        ["Adjunta tu comprobante", "Una captura de la transferencia del 50% sirve."],
        ["Te confirmo la hora", "Reviso tu abono y te respondo en un máximo de 24 horas."],
      ];
  return (
    <div>
      <SubHeader onBack={onBack} onHome={onHome} />
      <main className="mx-auto max-w-6xl px-3 py-8 sm:px-5">
        <div className="grid gap-6 rounded-3xl border border-line bg-card p-5 sm:p-10 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.12em] text-fog"><Icon name="cal" size={13} />AGENDAMIENTO · WOLF STUDIO</p>
            <h1 className="mt-3 text-4xl md:text-5xl">{online ? `¡Listo, ${first}! Tu hora quedó reservada` : `¡Casi listo, ${first}!`}</h1>
            <p className="mt-4 text-fog">{online
              ? "Recibí tu solicitud y tu comprobante. Nadie más puede tomar este horario mientras valido tu abono del 50%."
              : "Para reservar tu hora, envíame el mensaje de WhatsApp con el comprobante de tu abono del 50%."}</p>
            <div className="mt-6 rounded-2xl border border-line bg-deep p-6">
              <h2 className="text-xl">¿Qué pasa ahora?</h2>
              <ol className="mt-4 space-y-4 text-sm">
                {steps.map(([t, s], i) => (
                  <li key={t} className="flex gap-3">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full border border-line bg-deep text-xs font-medium text-stone">{i + 1}</span>
                    <span><b className="block font-medium">{t}</b><span className="break-words text-fog">{s}</span></span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button onClick={onHome} className={btnGold}>Volver al inicio</button>
              <a href={waLink(online ? "Hola Wolf Studio, quisiera reprogramar o consultar por mi sesión" : `Hola Wolf Studio, quiero agendar el ${long} de ${r.slot} (${r.type}). Te envío mi comprobante.`)} target="_blank" rel="noreferrer" className={btnDark}><Icon name="wa" />{online ? "Reprogramar o consultar por WhatsApp" : "Abrir WhatsApp"}</a>
            </div>
          </div>
          <aside className="rounded-2xl border border-line bg-deep p-6">
            <h2 className="text-xl">Resumen de tu sesión</h2>
            <span className="mt-3 inline-block rounded-full border border-line bg-deep px-3 py-1 text-xs font-medium uppercase tracking-[0.12em] text-stone">{online ? "Reservada · pendiente de validación" : "Pendiente de comprobante"}</span>
            <dl className="mt-5 space-y-4 border-t border-line pt-5">
              {[["Tipo de sesión", r.type], ["Fecha", long.charAt(0).toUpperCase() + long.slice(1)], ["Horario", r.slot]].map(([k, v]) => (
                <div key={k}><dt className="text-xs font-medium uppercase tracking-[0.12em] text-fog">{k}</dt><dd className="mt-0.5">{v}</dd></div>
              ))}
            </dl>
            <div className="mt-5 border-t border-line pt-5 text-sm"><p>{online ? "Abono del 50% enviado." : "Abono del 50% por enviar."}</p><p className="text-fog">El saldo se paga el día de la sesión.</p></div>
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  );
}
