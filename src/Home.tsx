import { useEffect, useRef, useState, type ReactNode } from "react";
import { plans, testimonials, SHOW_TESTIMONIALS, WA, EMAIL, brands, backstageMain, backstageCards, type Marca, type Video } from "./data";
import { VideoTile, VideoViewer } from "./Video";
import { usePortfolio, GridSkeleton, ErrorBox, SessionCard } from "./portfolio";
import { Icon, Logo, MobileMenu, Footer, Reveal, btnGold, btnStone, btnDark } from "./ui";
import { ScrollProgress, RevealText, Parallax } from "./motion";

type Props = { onOpen: (id: string) => void; onBook: (plan?: string) => void; onMore: (line: "evento" | "estudio") => void; onSection: (s: string) => void };

const WORDS = ["Festivales", "Shows en vivo", "Cosplay", "Retrato", "Book", "Embarazo", "Inmobiliaria", "Celebraciones"];

function SectionHead({ n, label, title, children }: { n: string; label: string; title: string; children?: ReactNode }) {
  return (
    <div>
      <p className="flex items-center gap-3 text-xs font-medium uppercase tracking-[0.12em] text-fog"><span className="text-stone">{n}</span><span className="h-px w-10 bg-white/25" />{label}</p>
      <h2 className="mt-4 text-4xl md:text-6xl"><RevealText text={title} /></h2>
      {children}
    </div>
  );
}

export default function Home({ onOpen, onBook, onMore, onSection }: Props) {
  const { status, sessions, reload } = usePortfolio();
  const [video, setVideo] = useState<Video | null>(null);
  const groups = (["Wolf PH", "Wolf Studio"] as Marca[]).map((marca) => ({ marca, items: sessions.filter((s) => s.marca === marca) })).filter((g) => g.items.length > 0);
  const go = onSection;
  const heroImg = useRef<HTMLImageElement>(null);

  // Parallax suave de la foto del hero (se desactiva con prefers-reduced-motion).
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => { if (heroImg.current) heroImg.current.style.transform = `translate3d(0, ${Math.min(window.scrollY, 900) * 0.07}px, 0) scale(1.1)`; });
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", on); };
  }, []);

  return (
    <div>
      <ScrollProgress />
      <header className="sticky top-0 z-40 bg-ink/80 backdrop-blur">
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
        <section className="mx-auto max-w-6xl px-5 pt-6 md:pt-14">
          <div className="grid items-center gap-10 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
            <div className="order-2 lg:order-1">
              <Reveal>
                <p className="text-xs font-medium uppercase tracking-[0.12em] text-fog">Wolf Studio · Wolf PH · Melipilla</p>
                <h1 className="mt-5 text-5xl leading-[1] sm:text-6xl xl:text-7xl"><RevealText text="Fotografía de eventos y estudio en Melipilla" /></h1>
                <p className="mt-6 max-w-md text-lg text-fog">Retratos, books y celebraciones con una mirada cercana. Te ayudo a sentirte cómodo frente a la cámara para que cada foto conserve tu esencia.</p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <button onClick={() => onBook()} className={`${btnGold} !px-7 !py-4`}><Icon name="cal" />Agendar sesión en estudio</button>
                  <a href={WA} target="_blank" rel="noreferrer" className={`${btnDark} !px-7 !py-4`}><Icon name="wa" />Cotizar evento por WhatsApp</a>
                </div>
              </Reveal>
            </div>
            <div className="relative order-1 mx-auto w-full max-w-md lg:order-2 lg:max-w-none">
              <div aria-hidden="true" className="absolute inset-0 hidden translate-x-5 translate-y-5 rounded-[2rem] bg-card lg:block" />
              <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-deep shadow-card">
                <img ref={heroImg} src="/img/portada.webp" alt="Fotógrafo con su cámara en la mano, frente a un fondo gris de estudio" fetchPriority="high" className="size-full scale-110 object-cover object-[center_20%] will-change-transform" />
              </div>
            </div>
          </div>
        </section>

        <div aria-hidden="true" className="mt-20 overflow-hidden bg-deep py-6 select-none">
          <div className="flex w-max animate-marquee gap-10 whitespace-nowrap font-serif text-4xl text-stone/50 motion-reduce:animate-none md:text-6xl">
            {[...WORDS, ...WORDS, ...WORDS, ...WORDS].map((w, i) => <span key={i} className="flex items-center gap-10">{w}<span className="text-2xl">·</span></span>)}
          </div>
        </div>

        <section id="portafolio" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-24">
          <Reveal><SectionHead n="01" label="Trabajo reciente" title="Portafolio"><p className="mt-3 max-w-md text-fog">Elige una sesión para ver su galería completa.</p></SectionHead></Reveal>
          {status === "loading" && <><GridSkeleton /><GridSkeleton /></>}
          {status === "error" && <ErrorBox onRetry={reload} />}
          {status === "ready" && groups.length === 0 && <p className="mt-8 rounded-2xl bg-card p-6 text-sm text-fog">Estoy preparando nuevas sesiones para el portafolio. Vuelve pronto.</p>}
          {status === "ready" && groups.map(({ marca, items }) => {
            const b = brands[marca];
            return (
              <div key={marca} className="mt-14">
                <Reveal className="flex items-baseline justify-between gap-3 border-b border-white/10 pb-4">
                  <h3 className="text-3xl md:text-4xl">{b.title}</h3>
                  <span className="text-xs font-medium tracking-wide text-fog">{b.handle}</span>
                </Reveal>
                <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:pb-12 lg:[&>*:nth-child(3n+2)]:mt-12">
                  {items.slice(0, 4).map((s, i) => (
                    <Reveal key={s.id} zoom delay={i * 90} className={i === 3 ? "hidden sm:block lg:hidden" : ""}><SessionCard s={s} onOpen={onOpen} /></Reveal>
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

        <section id="sobre-mi" className="mt-28 scroll-mt-20 bg-deep py-24">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 md:grid-cols-[1fr_1.2fr] md:gap-20">
            <Reveal>
              <SectionHead n="02" label="Fotógrafo · Melipilla" title="Sobre mí"><p className="mt-5 font-serif text-2xl text-stone">Aldo Navarro</p></SectionHead>
              <Parallax speed={-0.05}><p className="mt-10 font-serif text-3xl leading-snug text-stone md:text-4xl">Mi idea es que te sientas cómodo y que cada foto conserve tu esencia.</p></Parallax>
            </Reveal>
            <Reveal delay={120} className="space-y-5 leading-relaxed text-fog">
              <p>Soy Aldo Navarro, fotógrafo en Melipilla, Región Metropolitana. Trabajo con dos marcas: <span className="font-medium text-stone">Wolf PH (@xwolf.ph)</span> para la cobertura de eventos y <span className="font-medium text-stone">Wolf Studio (@wolf.studio.cl)</span> para las sesiones en estudio fotográfico.</p>
              <p>En eventos me enfoco en contar la historia tal como ocurre: cumpleaños y celebraciones íntimas, shows de bandas locales en pubs y eventos al aire libre, como encuentros otaku en plazas con escenario, números artísticos, concursos, público bailando y cosplayers. En esos eventos también hago sesiones de cosplay en el lugar. Mi mirada es documental, con luz ambiente y retratos espontáneos. En el estudio dirijo sesiones personalizadas de retrato, book, embarazo, grupales y campañas de producto, cuidando la iluminación, las poses y cada detalle.</p>
              <p>Quiero que el resultado sea un recuerdo que quieras volver a mirar.</p>
              <ul className="grid gap-3 pt-3 text-sm sm:grid-cols-2">
                {["Festivales y eventos al aire libre", "Shows en vivo y bandas", "Encuentros otaku y cosplay", "Sesiones en estudio"].map((t) => (
                  <li key={t} className="flex items-center gap-3 rounded-full bg-card px-4 py-3 text-stone"><span className="size-1.5 rounded-full bg-fog" />{t}</li>
                ))}
              </ul>
            </Reveal>
          </div>
        </section>

        <section id="backstage" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-28">
          <div className="grid gap-8 md:grid-cols-[minmax(0,20rem)_1fr] md:gap-x-16 md:gap-y-8">
            <Reveal className="md:col-start-2 md:row-start-1">
              <SectionHead n="03" label="Backstage" title="Así es una sesión"><p className="mt-5 max-w-md text-lg text-fog">Te guío en cada pose. Tú solo disfruta el proceso.</p></SectionHead>
            </Reveal>
            <Reveal delay={100} className="md:col-start-1 md:row-span-3 md:row-start-1">
              <Parallax speed={0.04}><VideoTile v={backstageMain} onOpen={setVideo} label={backstageMain.titulo} className="shadow-card" /></Parallax>
            </Reveal>
            <ul className="grid grid-cols-3 gap-3 md:col-start-2 md:row-start-2 md:max-w-lg md:self-start">
              {backstageCards.map((v, i) => (
                <li key={v.id}><Reveal delay={i * 100}><VideoTile v={v} onOpen={setVideo} className="transition duration-300 hover:-translate-y-1" /><p className="mt-2 text-xs font-medium text-stone">{v.titulo}</p></Reveal></li>
              ))}
            </ul>
            <div className="md:col-start-2 md:row-start-3 md:self-start">
              <button onClick={() => onBook()} className={`${btnGold} !px-7 !py-4`}><Icon name="cal" />Agendar sesión</button>
            </div>
          </div>
        </section>

        <section id="servicios" className="mt-28 scroll-mt-20 bg-card py-24">
          <div className="mx-auto max-w-6xl px-5">
            <Reveal><SectionHead n="04" label="Experiencia" title="Planes y servicios"><p className="mt-3 max-w-md text-fog">Más que fotos, una experiencia. Elige tu plan en estudio o cotiza tu cobertura de evento.</p></SectionHead></Reveal>
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {plans.map((p, i) => (
                <Reveal key={p.name} delay={i * 80} className="h-full">
                  <article className="flex h-full flex-col rounded-3xl bg-deep p-6 transition duration-300 hover:-translate-y-1.5">
                    <p className="text-xs font-medium uppercase tracking-[0.12em] text-fog">{p.tag}</p>
                    <h3 className="mt-3 text-2xl">{p.name}</h3>
                    <p className="mt-2 text-sm font-medium tracking-wide text-stone">{p.price}<span className="block text-xs text-fog">{p.meta}</span></p>
                    <ul className="mt-5 flex-1 space-y-2.5 text-sm text-fog">
                      {p.items.map((it) => <li key={it} className="flex gap-2"><span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-fog" />{it}</li>)}
                    </ul>
                    {p.kind === "cotizar"
                      ? <a href={WA} target="_blank" rel="noreferrer" className={`${btnStone} mt-6 w-full`}><Icon name="wa" />{p.cta}</a>
                      : <button onClick={() => onBook(p.slug)} className={`${btnGold} mt-6 w-full`}>{p.cta}</button>}
                  </article>
                </Reveal>
              ))}
            </div>
            <p className="mt-6 text-sm text-fog"><span className="font-medium text-stone">Extras:</span> foto adicional $4.000 CLP c/u · foto impresa A4 $5.000 CLP c/u</p>
            <p className="mt-2 text-sm text-fog">Los valores "desde" corresponden a lo que incluye cada plan. Si quieres algo más, lo cotizamos aparte por WhatsApp.</p>
            <Reveal className="mt-8 flex flex-col gap-5 rounded-3xl bg-deep p-7 md:flex-row md:items-center md:justify-between md:p-9">
              <div className="max-w-xl">
                <p className="text-xs font-medium uppercase tracking-[0.12em] text-fog">Evento</p>
                <h3 className="mt-2 text-3xl">Cobertura de eventos · Wolf PH</h3>
                <p className="mt-2 text-fog">Los eventos se cotizan por WhatsApp según la duración y el tipo de evento. Cuéntame qué tienes en mente y te respondo con una propuesta.</p>
              </div>
              <a href={WA} target="_blank" rel="noreferrer" className={`${btnStone} !px-7 !py-4`}><Icon name="wa" />Cotizar evento</a>
            </Reveal>
          </div>
        </section>

        {/* Opiniones de clientes: ocultas hasta tener reales (SHOW_TESTIMONIALS en data.ts). */}
        {SHOW_TESTIMONIALS && (
          <section className="mx-auto max-w-6xl px-5 pt-28">
            <Reveal><SectionHead n="05" label="Quienes ya posaron" title="Lo que dicen" /></Reveal>
            <div className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
              {testimonials.map((t, i) => (
                <Reveal key={t.who} delay={i * 100}>
                  <figure>
                    <span aria-hidden="true" className="block font-serif text-7xl leading-none text-white/20">“</span>
                    <blockquote className="-mt-3 text-base leading-relaxed text-stone">{t.text}</blockquote>
                    <figcaption className="mt-5 text-xs font-medium uppercase tracking-[0.12em] text-fog">{t.who}</figcaption>
                  </figure>
                </Reveal>
              ))}
            </div>
          </section>
        )}

        <section className="mx-auto max-w-6xl px-5 py-28">
          <Reveal className="rounded-[2rem] bg-card px-7 py-14 text-center shadow-card md:px-16 md:py-20">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-fog">Agendamiento online · abono 50%</p>
            <h2 className="mx-auto mt-4 max-w-3xl text-4xl md:text-6xl"><RevealText text="¿Listo para agendar tu sesión?" /></h2>
            <p className="mx-auto mt-5 max-w-xl text-fog">Completa el formulario de Wolf Studio, selecciona tu bloque horario (viernes y sábado), adjunta tu comprobante de transferencia y recibe la confirmación de tu hora.</p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <button onClick={() => onBook()} className={`${btnGold} !px-7 !py-4`}><Icon name="cal" />Agendar sesión en estudio</button>
              <a href={WA} target="_blank" rel="noreferrer" className={`${btnDark} !px-7 !py-4`}><Icon name="wa" />Cotizar evento por WhatsApp</a>
            </div>
            <p className="mt-8 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm text-fog"><Icon name="pin" />Ortúzar 137, Melipilla, Región Metropolitana, Chile · <Icon name="mail" />{EMAIL}</p>
          </Reveal>
        </section>
      </main>

      {video && <VideoViewer v={video} onClose={() => setVideo(null)} />}
      <Footer />

      <div className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-2 gap-3 border-t border-white/10 bg-ink/95 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
        <a href={WA} target="_blank" rel="noreferrer" className={btnStone}><Icon name="wa" />Cotizar</a>
        <button onClick={() => onBook()} className={btnGold}><Icon name="cal" />Agendar</button>
      </div>
    </div>
  );
}
