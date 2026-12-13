import { useState } from "react";
import { plans, testimonials, SHOW_TESTIMONIALS, WA, EMAIL, brands, backstageMain, backstageCards, type Marca, type Video } from "./data";
import { VideoTile, VideoViewer } from "./Video";
import { usePortfolio, GridSkeleton, ErrorBox, SessionCard } from "./portfolio";
import { Icon, Logo, MobileMenu, Footer, btnGold, btnStone, btnDark } from "./ui";

type Props = { onOpen: (id: string) => void; onBook: (plan?: string) => void; onMore: (line: "evento" | "estudio") => void; onSection: (s: string) => void };

export default function Home({ onOpen, onBook, onMore, onSection }: Props) {
  const { status, sessions, reload } = usePortfolio();
  const [video, setVideo] = useState<Video | null>(null);
  const groups = (["Wolf PH", "Wolf Studio"] as Marca[]).map((marca) => ({ marca, items: sessions.filter((s) => s.marca === marca) })).filter((g) => g.items.length > 0);
  const go = onSection;

  return (
    <div>
      <header className="sticky top-0 z-40 border-b border-line bg-ink/90 backdrop-blur">
        <div className="mx-auto flex h-[var(--header-h)] max-w-6xl items-center justify-between gap-4 px-5">
          <Logo onClick={() => window.scrollTo({ top: 0 })} />
          <nav className="hidden items-center gap-7 text-sm lg:flex" aria-label="Menú principal">
            <button onClick={() => go("portafolio")} className="min-h-11 cursor-pointer hover:text-white">Portafolio</button>
            <button onClick={() => go("sobre-mi")} className="min-h-11 cursor-pointer hover:text-white">Sobre mí</button>
            <button onClick={() => go("backstage")} className="min-h-11 cursor-pointer hover:text-white">Backstage</button>
            <button onClick={() => go("servicios")} className="min-h-11 cursor-pointer hover:text-white">Servicios</button>
          </nav>
          <div className="flex items-center gap-2">
            <div className="hidden gap-2 md:flex">
            <a href={WA} target="_blank" rel="noreferrer" className={`${btnStone} !py-2`}><Icon name="wa" />WhatsApp</a>
            <button onClick={() => onBook()} className={`${btnGold} !py-2`}>Agendar sesión</button>
            </div>
            <MobileMenu onSection={go} onBook={() => onBook()} />
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-5 pt-8">
          <div className="grid overflow-hidden rounded-3xl border border-line bg-card md:grid-cols-[1.1fr_1fr]">
            <div className="flex flex-col justify-end gap-6 p-7 md:p-12">
              <h1 className="text-4xl leading-[1.05] sm:text-5xl md:text-6xl">Fotografía de eventos y estudio en Melipilla</h1>
              <p className="max-w-md text-fog">Retratos, books y celebraciones con una mirada cercana. Te ayudo a sentirte cómodo frente a la cámara para que cada foto conserve tu esencia.</p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <button onClick={() => onBook()} className={btnGold}><Icon name="cal" />Agendar sesión en estudio</button>
                <a href={WA} target="_blank" rel="noreferrer" className={btnDark}><Icon name="wa" />Cotizar evento por WhatsApp</a>
              </div>
            </div>
            <div className="order-first aspect-[4/5] md:order-none">
              <img src="/img/portada.webp" alt="Fotógrafo de Wolf Studio de perfil, con el logo del lobo en el polerón, frente al mar" fetchPriority="high" className="size-full object-cover object-[center_20%]" />
            </div>
          </div>
        </section>

        <section id="portafolio" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-20">
          <h2 className="text-3xl md:text-4xl">Portafolio</h2>
          <p className="mt-2 max-w-md text-sm text-fog">Elige una sesión para ver su galería completa.</p>
          {status === "loading" && <><GridSkeleton /><GridSkeleton /></>}
          {status === "error" && <ErrorBox onRetry={reload} />}
          {status === "ready" && groups.length === 0 && <p className="mt-8 rounded-2xl border border-line bg-card p-6 text-sm text-fog">Estoy preparando nuevas sesiones para el portafolio. Vuelve pronto.</p>}
          {status === "ready" && groups.map(({ marca, items }) => {
            const b = brands[marca];
            return (
              <div key={marca} className="mt-10">
                <div className="flex items-baseline justify-between gap-3 border-b border-line pb-3">
                  <h3 className="text-2xl">{b.title}</h3>
                  <span className="text-xs font-medium tracking-wide text-fog">{b.handle}</span>
                </div>
                <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {items.slice(0, 4).map((s, i) => (
                    <div key={s.id} className={i === 3 ? "hidden sm:block lg:hidden" : ""}><SessionCard s={s} onOpen={onOpen} /></div>
                  ))}
                </div>
                {items.length > 3 && (
                  <div className="mt-6 text-center">
                    <button onClick={() => onMore(b.line)} className={`${btnDark} sm:max-lg:hidden`}>Ver todas <Icon name="right" size={14} /></button>
                  </div>
                )}
                {items.length > 4 && (
                  <div className="mt-6 hidden text-center sm:max-lg:block">
                    <button onClick={() => onMore(b.line)} className={btnDark}>Ver todas <Icon name="right" size={14} /></button>
                  </div>
                )}
              </div>
            );
          })}
        </section>

        <section id="sobre-mi" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-20">
          <div className="grid gap-8 rounded-3xl border border-line bg-card p-7 md:grid-cols-[1fr_1.3fr] md:gap-12 md:p-12">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-fog">FOTÓGRAFO · MELIPILLA</p>
              <h2 className="mt-3 text-3xl md:text-4xl">Sobre mí</h2>
              <p className="mt-4 font-serif text-xl text-stone">Aldo Navarro</p>
            </div>
            <div className="space-y-4 text-sm leading-relaxed text-fog">
              <p>Soy Aldo Navarro, fotógrafo en Melipilla, Región Metropolitana. Trabajo con dos marcas: <span className="font-medium text-stone">Wolf PH (@xwolf.ph)</span> para la cobertura de eventos y <span className="font-medium text-stone">Wolf Studio (@wolf.studio.cl)</span> para las sesiones en estudio fotográfico.</p>
              <p>En eventos me enfoco en contar la historia tal como ocurre: cumpleaños y celebraciones íntimas, shows de bandas locales en pubs y eventos al aire libre, como encuentros otaku en plazas con escenario, números artísticos, concursos, público bailando y cosplayers. En esos eventos también hago sesiones de cosplay en el lugar. Mi mirada es documental, con luz ambiente y retratos espontáneos. En el estudio dirijo sesiones personalizadas de retrato, book, embarazo, grupales y campañas de producto, cuidando la iluminación, las poses y cada detalle.</p>
              <p>Mi idea es que te sientas cómodo y que cada foto conserve tu esencia, para que el resultado sea un recuerdo que quieras volver a mirar.</p>
              <ul className="grid gap-2 pt-2 sm:grid-cols-2">
                {["Festivales y eventos al aire libre", "Shows en vivo y bandas", "Encuentros otaku y cosplay", "Sesiones en estudio"].map((t) => (
                  <li key={t} className="flex items-center gap-2 text-stone"><span className="size-1.5 rounded-full bg-fog" />{t}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="backstage" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-20">
          <div className="grid gap-8 md:grid-cols-[minmax(0,19rem)_1fr] md:gap-x-12 md:gap-y-6">
            <div className="md:col-start-2 md:row-start-1">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-fog">BACKSTAGE</p>
              <h2 className="mt-3 text-3xl md:text-4xl">Así es una sesión</h2>
              <p className="mt-4 max-w-md text-fog">Te guío en cada pose. Tú solo disfruta el proceso.</p>
            </div>
            <div className="md:col-start-1 md:row-span-3 md:row-start-1">
              <VideoTile v={backstageMain} onOpen={setVideo} label={backstageMain.titulo} />
            </div>
            <ul className="grid grid-cols-3 gap-3 md:col-start-2 md:row-start-2 md:max-w-lg md:self-start">
              {backstageCards.map((v) => (
                <li key={v.id}><VideoTile v={v} onOpen={setVideo} /><p className="mt-2 text-xs font-medium text-stone">{v.titulo}</p></li>
              ))}
            </ul>
            <div className="md:col-start-2 md:row-start-3 md:self-start">
              <button onClick={() => onBook()} className={btnGold}><Icon name="cal" />Agendar sesión</button>
            </div>
          </div>
        </section>

        <section id="servicios" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-20">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="text-3xl md:text-4xl">Planes y servicios</h2>
              <p className="mt-2 max-w-md text-sm text-fog">Más que fotos, una experiencia. Elige tu plan en estudio o cotiza tu cobertura de evento.</p>
            </div>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            {plans.map((p) => (
              <article key={p.name} className="flex flex-col rounded-2xl border border-line bg-deep p-6">
                <p className="text-xs font-medium uppercase tracking-[0.12em] text-fog">{p.tag}</p>
                <h3 className="mt-2 text-2xl">{p.name}</h3>
                <p className="mt-1 text-sm font-medium tracking-wide text-stone">{p.price} · {p.meta}</p>
                <ul className="mt-4 flex-1 space-y-2 text-sm text-fog">
                  {p.items.map((it) => <li key={it} className="flex gap-2"><span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-fog" />{it}</li>)}
                </ul>
                {p.kind === "cotizar"
                  ? <a href={WA} target="_blank" rel="noreferrer" className={`${btnStone} mt-6 w-full`}><Icon name="wa" />{p.cta}</a>
                  : <button onClick={() => onBook(p.slug)} className={`${btnGold} mt-6 w-full`}>{p.cta}</button>}
              </article>
            ))}
          </div>
          <p className="mt-5 text-sm text-fog"><span className="font-medium text-stone">Extras:</span> foto adicional $4.000 CLP c/u · foto impresa A4 $5.000 CLP c/u</p>
          <p className="mt-2 text-sm text-fog">Los valores "desde" corresponden a lo que incluye cada plan. Si quieres algo más, lo cotizamos aparte por WhatsApp.</p>
          <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-line bg-card p-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-fog">Evento</p>
              <h3 className="mt-2 text-2xl">Cobertura de eventos · Wolf PH</h3>
              <p className="mt-2 text-sm text-fog">Los eventos se cotizan por WhatsApp según la duración y el tipo de evento. Cuéntame qué tienes en mente y te respondo con una propuesta.</p>
            </div>
            <a href={WA} target="_blank" rel="noreferrer" className={btnStone}><Icon name="wa" />Cotizar evento</a>
          </div>
          {SHOW_TESTIMONIALS && (
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {testimonials.map((t) => (
                <figure key={t.who} className="rounded-2xl border border-line bg-card p-5">
                  <figcaption className="text-xs font-medium uppercase tracking-[0.12em] text-fog">{t.who}</figcaption>
                  <blockquote className="mt-3 text-sm italic text-stone">“{t.text}”</blockquote>
                </figure>
              ))}
            </div>
          )}
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20">
          <div className="flex flex-col gap-8 rounded-3xl border border-line bg-card p-7 md:flex-row md:items-center md:justify-between md:p-10">
            <div className="max-w-xl">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-fog">AGENDAMIENTO ONLINE · ABONO 50%</p>
              <h2 className="mt-3 text-3xl md:text-4xl">¿Listo para agendar tu sesión?</h2>
              <p className="mt-3 text-sm text-fog">Completa el formulario de Wolf Studio, selecciona tu bloque horario (viernes y sábado), adjunta tu comprobante de transferencia y recibe la confirmación de tu hora.</p>
            </div>
            <div className="flex flex-col gap-3 md:min-w-72">
              <button onClick={() => onBook()} className={btnGold}><Icon name="cal" />Agendar sesión en estudio</button>
              <a href={WA} target="_blank" rel="noreferrer" className={btnDark}><Icon name="wa" />Cotizar evento por WhatsApp</a>
            </div>
          </div>
          <p className="mt-6 flex flex-wrap items-center gap-2 text-sm text-fog"><Icon name="pin" />Ortúzar 137, Melipilla, Región Metropolitana, Chile · <Icon name="mail" />{EMAIL}</p>
        </section>
      </main>

      {video && <VideoViewer v={video} onClose={() => setVideo(null)} />}
      <Footer />

      <div className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-2 gap-3 border-t border-line bg-ink/95 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
        <a href={WA} target="_blank" rel="noreferrer" className={btnStone}><Icon name="wa" />Cotizar</a>
        <button onClick={() => onBook()} className={btnGold}><Icon name="cal" />Agendar</button>
      </div>
    </div>
  );
}
