import { useCallback, useEffect, useRef, useState } from "react";
import { coverOf, enfoqueOf, fetchPortfolio, type Session } from "./data";
import { Icon, btnGold } from "./ui";
import { Parallax } from "./motion";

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
    <div className="animate-pulse overflow-hidden rounded-3xl bg-card" aria-hidden="true">
      <div className="aspect-square bg-line/40" />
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
    <button onClick={() => onOpen(s.id)} className="group flex h-full w-full flex-col overflow-hidden rounded-3xl bg-card text-left shadow-card cursor-pointer transition duration-300 hover:-translate-y-1.5">
      <div className="relative aspect-square w-full shrink-0 overflow-hidden bg-deep">
        {cover && <Parallax speed={0.02} maxFrac={0.03} className="absolute inset-0" inner="size-full"><img src={cover} alt={s.fotos[0]?.alt ?? s.titulo} loading="lazy" style={{ objectPosition: enfoqueOf(s) }} className="size-full origin-[50%_30%] scale-[1.1] object-cover transition duration-500 group-hover:scale-[1.16]" /></Parallax>}
        <span className="pointer-events-none absolute left-3 top-3 rounded-full border border-white/20 bg-deep/85 px-3 py-1 text-xs font-medium tracking-wide text-stone backdrop-blur-sm">{s.categoria}</span>
        <span className="pointer-events-none absolute inset-0 grid place-items-center bg-black/40 opacity-0 transition duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"><span className="rounded-full border border-white/50 bg-black/50 px-4 py-2 text-xs font-medium uppercase tracking-[0.12em] text-white">Ver galería</span></span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        {s.lugar && <p className="text-xs font-medium uppercase tracking-[0.12em] text-fog">{s.lugar}</p>}
        <h3 className="line-clamp-2 font-serif text-xl font-semibold" title={s.titulo}>{s.titulo}</h3>
        {s.descripcion && <p className="line-clamp-2 text-sm text-fog">{s.descripcion}</p>}
        <span className="mt-auto hidden items-center gap-1.5 pt-1 text-xs font-medium uppercase tracking-[0.12em] text-fog [@media(hover:none)]:inline-flex">Ver galería <Icon name="right" size={13} /></span>
      </div>
    </button>
  );
}
