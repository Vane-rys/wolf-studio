import { useEffect, useRef, useState, type ReactNode } from "react";
import { WA, brands, coverOf, enfoqueOf } from "./data";
import Lightbox from "./Lightbox";
import { ScrollProgress } from "./motion";
import { VideoTile, VideoViewer } from "./Video";
import { usePortfolio, ErrorBox } from "./portfolio";
import { Icon, Footer, SubHeader, btnGold, btnDark } from "./ui";

// Número de columnas del mosaico: 2 en móvil y tablet, 3 desde 1024 px.
function useColumns() {
  const q = "(min-width: 1024px)";
  const [c, setC] = useState(() => (window.matchMedia(q).matches ? 3 : 2));
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setC(m.matches ? 3 : 2);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return c;
}

type Props = {
  id: string; onSelect: (id: string) => void; onBack: () => void; onBook: () => void; onHome: () => void;
  onList: (line: "evento" | "estudio") => void; onPortfolio: () => void;
};

export default function Detail({ id, onSelect, onBack, onBook, onHome, onList, onPortfolio }: Props) {
  const { status, sessions, reload } = usePortfolio();
  const [lb, setLb] = useState<number | null>(null);
  const [video, setVideo] = useState(false);
  const grid = useRef<HTMLDivElement>(null);
  const cols = useColumns();
  useEffect(() => { setLb(null); setVideo(false); }, [id]);

  const s = sessions.find((x) => x.id === id);
  // Al cerrar, el foco vuelve a la miniatura de la foto que se estaba viendo.
  const closeLb = () => {
    const i = lb;
    setLb(null);
    requestAnimationFrame(() => grid.current?.querySelector<HTMLElement>(`[data-photo="${i}"]`)?.focus());
  };

  const shell = (children: ReactNode) => (
    <div>
      <ScrollProgress />
      <SubHeader onBack={onBack} onBook={onBook} onHome={onHome} />
      <main className="mx-auto max-w-6xl px-5 py-8">{children}</main>
      <Footer />
    </div>
  );

  if (status === "loading") return shell(
    <div role="status" aria-live="polite" className="animate-pulse">
      <p className="sr-only">Cargando sesión...</p>
      <div className="grid overflow-hidden rounded-3xl bg-card shadow-card md:grid-cols-[1.4fr_1fr]">
        <div className="h-72 bg-line/40 md:h-auto md:min-h-[400px]" />
        <div className="space-y-4 p-7"><div className="h-4 w-1/3 rounded bg-line/50" /><div className="h-8 w-4/5 rounded bg-line/50" /><div className="h-4 w-full rounded bg-line/40" /><div className="h-4 w-3/4 rounded bg-line/40" /></div>
      </div>
    </div>);
  if (status === "error") return shell(<ErrorBox onRetry={reload} />);
  if (!s) return shell(
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="text-3xl">Esta sesión ya no está disponible</h1>
      <p className="mt-3 text-sm text-fog">Puede que el link sea antiguo o que la sesión ya no esté publicada.</p>
      <button onClick={onPortfolio} className={`${btnDark} mt-6`}>Ver portafolio</button>
    </div>);

  const b = brands[s.marca];
  const mine = sessions.filter((x) => x.marca === s.marca);
  const i = mine.findIndex((x) => x.id === s.id);
  const prev = mine[i - 1], next = mine[i + 1];
  const cover = coverOf(s);
  const facts = [["Categoría", s.categoria], ["Lugar", s.lugar], ["Entrega", s.entrega]].filter(([, v]) => v) as [string, string][];
  const bts = s.backstage ? { id: s.id, titulo: `Backstage de ${s.titulo}`, poster: cover ?? "", url: s.backstage } : null;

  return shell(
    <>
      <section className="grid overflow-hidden rounded-3xl bg-card shadow-card md:grid-cols-[1fr_1.1fr]">
        {cover ? <img src={cover} alt={s.fotos[0]?.alt ?? s.titulo} style={{ objectPosition: enfoqueOf(s) }} className="aspect-[4/5] w-full object-cover" /> : <div className="aspect-[4/5] bg-deep" />}
        <div className="p-7">
          <span className="inline-block rounded-full bg-deep px-3 py-1 text-xs font-medium tracking-wide text-stone">{s.marca}</span>
          <h1 className="mt-5 break-words text-3xl md:text-4xl">{s.titulo}</h1>
          {s.descripcion && <p className="mt-4 text-sm leading-relaxed text-fog">{s.descripcion}</p>}
          {facts.length > 0 && (
            <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5 border-t border-white/10 pt-5">
              {facts.map(([k, v]) => (
                <div key={k}><dt className="text-xs font-medium uppercase tracking-[0.12em] text-fog">{k}</dt><dd className="mt-1 text-sm">{v}</dd></div>
              ))}
            </dl>
          )}
        </div>
      </section>

      <div className="mt-12 flex items-end justify-between">
        <h2 id="galeria" className="scroll-mt-[calc(var(--header-h)+1px)] text-2xl">Galería de la sesión</h2>
        <span className="text-xs font-medium uppercase tracking-[0.12em] text-fog">{s.fotos.length} {s.fotos.length === 1 ? "foto" : "fotos"}</span>
      </div>
      {s.fotos.length === 0 ? (
        <p className="mt-5 rounded-2xl bg-card p-6 text-sm text-fog">Estoy subiendo las fotos de esta sesión.</p>
      ) : (
        // Mosaico: las fotos se reparten en orden por filas (1, 2, 3, 1, 2, 3...), cada columna respeta la proporción de sus fotos.
        <div ref={grid} className="mt-5 flex items-start gap-4">
          {Array.from({ length: cols }, (_, c) => (
            <div key={c} className="flex min-w-0 flex-1 flex-col gap-4">
              {s.fotos.map((p, k) => k % cols === c && (
                <button key={k} data-photo={k} onClick={() => setLb(k)} aria-label={`Ampliar foto ${k + 1} de ${s.fotos.length}: ${p.alt}`}
                  className="group relative block w-full overflow-hidden rounded-2xl bg-card cursor-pointer">
                  <img src={p.src} alt={p.alt} width={p.ancho} height={p.alto} loading={k >= 5 ? "lazy" : "eager"} className="h-auto w-full transition duration-500 group-hover:scale-[1.03]" />
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
      {bts && (
        <section className="mt-12" aria-labelledby="backstage-titulo">
          <h2 id="backstage-titulo" className="text-2xl">Backstage de esta sesión</h2>
          <div className="mt-5 w-full max-w-[16rem]">
            <VideoTile v={bts} onOpen={() => setVideo(true)} />
          </div>
        </section>
      )}
      {video && bts && <VideoViewer v={bts} onClose={() => setVideo(false)} />}
      {lb !== null && <Lightbox photos={s.fotos} index={lb} onIndex={setLb} onClose={closeLb} />}

      <nav aria-label="Más sesiones" className="mt-10 border-t border-white/10 pt-8">
        <div className="grid gap-3 sm:grid-cols-2">
          {prev ? <button onClick={() => onSelect(prev.id)} className={`${btnDark} !justify-start text-left`}><span className="rotate-180"><Icon name="right" size={14} /></span><span className="min-w-0"><span className="block text-xs text-fog">Sesión anterior</span><span className="block truncate">{prev.titulo}</span></span></button> : <span />}
          {next ? <button onClick={() => onSelect(next.id)} className={`${btnDark} !justify-end text-right`}><span className="min-w-0"><span className="block text-xs text-fog">Sesión siguiente</span><span className="block truncate">{next.titulo}</span></span><Icon name="right" size={14} /></button> : <span />}
        </div>
        <p className="mt-5 text-center"><button onClick={() => onList(b.line)} className="min-h-11 text-sm text-stone underline underline-offset-4 cursor-pointer hover:text-white">Ver todas las sesiones de {s.marca}</button></p>
      </nav>

      <section className="mt-12 flex flex-col gap-6 rounded-3xl bg-card shadow-card p-7 md:flex-row md:items-center md:justify-between">
        <div className="max-w-lg">
          <h2 className="text-2xl">¿Quieres una sesión con este estilo?</h2>
          <p className="mt-2 text-sm text-fog">Si es una sesión en estudio, agenda tu fecha en el formulario con abono del 50%. Si es un evento, escríbeme por WhatsApp y lo cotizamos.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <a href={WA} target="_blank" rel="noreferrer" className={btnDark}><Icon name="wa" />Cotizar por WhatsApp</a>
          {b.line === "estudio" && <button onClick={onBook} className={btnGold}><Icon name="cal" />Agendar sesión en estudio</button>}
        </div>
      </section>
    </>
  );
}
