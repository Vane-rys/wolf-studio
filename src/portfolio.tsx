import { useCallback, useEffect, useRef, useState } from "react";
import { coverOf, fetchPortfolio, type Session } from "./data";
import { Icon, btnGold } from "./ui";

let cache: Session[] | null = null;

export function usePortfolio() {
  const [state, setState] = useState<{ status: "loading" | "error" | "ready"; sessions: Session[] }>(() =>
    cache ? { status: "ready", sessions: cache } : { status: "loading", sessions: [] });
  const token = useRef(0);
  const load = useCallback((force = false) => {
    const t = ++token.current;
    if (force) cache = null;
    if (cache) { setState({ status: "ready", sessions: cache }); return; }
    setState({ status: "loading", sessions: [] });
    fetchPortfolio()
      .then((r) => { if (t === token.current) { cache = r; setState({ status: "ready", sessions: r }); } })
      .catch(() => { if (t === token.current) setState({ status: "error", sessions: [] }); });
  }, []);
  useEffect(() => { load(); return () => { token.current++; }; }, [load]);
  return { ...state, reload: () => load(true) };
}

export function ErrorBox({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="mt-8 rounded-2xl border border-error/40 bg-error/10 p-6 text-error-soft">
      <p className="flex items-start gap-2"><span className="mt-0.5 text-error"><Icon name="info" size={18} /></span>No pudimos cargar el portafolio. Inténtalo de nuevo en unos minutos.</p>
      <button type="button" onClick={onRetry} className={`${btnGold} mt-4`}>Reintentar</button>
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl border border-line bg-card" aria-hidden="true">
      <div className="aspect-[4/5] bg-line/40" />
      <div className="space-y-3 p-5"><div className="h-3 w-1/3 rounded bg-line/50" /><div className="h-5 w-4/5 rounded bg-line/50" /><div className="h-4 w-full rounded bg-line/40" /></div>
    </div>
  );
}
export function GridSkeleton({ n = 3 }: { n?: number }) {
  return (
    <div role="status" aria-live="polite" className="mt-5">
      <p className="sr-only">Cargando portafolio...</p>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: n }).map((_, i) => <CardSkeleton key={i} />)}</div>
    </div>
  );
}

export function SessionCard({ s, onOpen }: { s: Session; onOpen: (id: string) => void }) {
  const cover = coverOf(s);
  return (
    <button onClick={() => onOpen(s.id)} className="group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-line bg-card text-left cursor-pointer transition hover:border-fog">
      <div className="relative aspect-[4/5] w-full shrink-0 overflow-hidden bg-deep">
        {cover && <img src={cover} alt={s.fotos[0]?.alt ?? s.titulo} loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-105" />}
        <span className="pointer-events-none absolute inset-0 grid place-items-center bg-black/40 opacity-0 transition duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"><span className="rounded-full border border-white/50 bg-black/50 px-4 py-2 text-xs font-medium uppercase tracking-[0.12em] text-white">Ver galería</span></span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-fog">{s.categoria}{s.lugar ? ` · ${s.lugar}` : ""}</p>
        <h3 className="line-clamp-2 font-serif text-xl font-semibold" title={s.titulo}>{s.titulo}</h3>
        {s.descripcion && <p className="line-clamp-3 text-sm text-fog">{s.descripcion}</p>}
        <span className="mt-auto hidden items-center gap-1.5 pt-1 text-xs font-medium uppercase tracking-[0.12em] text-fog [@media(hover:none)]:inline-flex">Ver galería <Icon name="right" size={13} /></span>
      </div>
    </button>
  );
}

// Agrupa las sesiones por sección (su categoría), en el orden en que aparecen.
export function SectionedGrid({ items, onOpen }: { items: Session[]; onOpen: (id: string) => void }) {
  const secciones: { nombre: string; items: Session[] }[] = [];
  for (const s of items) {
    const g = secciones.find((x) => x.nombre === s.categoria);
    if (g) g.items.push(s); else secciones.push({ nombre: s.categoria, items: [s] });
  }
  return (
    <div className="mt-6 space-y-10">
      {secciones.map((g) => (
        <section key={g.nombre} aria-label={g.nombre}>
          <h4 className="border-b border-line pb-2 text-xs font-medium uppercase tracking-[0.12em] text-stone">{g.nombre}</h4>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {g.items.map((s) => <SessionCard key={s.id} s={s} onOpen={onOpen} />)}
          </div>
        </section>
      ))}
    </div>
  );
}
