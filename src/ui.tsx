import { useEffect, useRef, useState, type ReactNode } from "react";
import { WA, EMAIL, ADDRESS, TIKTOK } from "./data";

const paths: Record<string, ReactNode> = {
  camera: <><path d="M4 8h3l1.5-2h7L17 8h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  wa: <><path d="M3 21l1.6-4.7A9 9 0 1 1 8 19.4z" /><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1.2-1.7-2.2-1-1 .8c-1-.5-1.8-1.3-2.3-2.3l.8-1-1-2.2z" /></>,
  ig: <><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r="0.6" fill="currentColor" /></>,
  tt: <path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.3 2.6 2 4.4 5 4.6" />,
  chat: <path d="M4 5h16v11H9l-5 4z" />,
  cal: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></>,
  arrow: <path d="M19 12H5m6-6-6 6 6 6" />,
  right: <path d="M5 12h14m-6-6 6 6-6 6" />,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 7 9-7" /></>,
  bank: <path d="M3 9l9-5 9 5M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18" />,
  upload: <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M12 17v-6m-3 3 3-3 3 3" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 8v5m0 3h.01" /></>,
  chevron: <path d="m6 9 6 6 6-6" />,
  play: <path d="M8 5v14l11-7z" fill="currentColor" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  pin: <><path d="M12 21s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z" /><circle cx="12" cy="9" r="2.5" /></>,
};

export function Icon({ name, size = 16 }: { name: keyof typeof paths | string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      {paths[name]}
    </svg>
  );
}

const base = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full text-sm font-semibold whitespace-nowrap transition hover:brightness-110 active:scale-[0.98] cursor-pointer";
export const btnGold = `${base} bg-gold text-[#1E1E1E] px-5 py-3`;
export const btnStone = `${base} bg-stone text-[#1E1E1E] px-5 py-3`;
export const btnDark = `${base} bg-deep text-[#F0F0F0] px-5 py-3`;

// Logo de Wolf Studio (cabeza de lobo con lente de cámara), en blanco sobre el fondo gris.
// Archivo: public/logo-wolf-studio.png (blanco sobre transparente). Si falta, se ve el placeholder.
export function LogoMark({ size = "size-14" }: { size?: string }) {
  const [failed, setFailed] = useState(false);
  if (!failed) return <img src="/logo-wolf-studio.png" alt="" aria-hidden="true" onError={() => setFailed(true)} className={`${size} shrink-0 object-contain`} />;
  return (
    <span aria-hidden="true" className={`${size} grid shrink-0 place-items-center border border-dashed border-fog p-1 text-center text-xs leading-tight text-fog`}>[Logo Wolf Studio]</span>
  );
}

// Aparece suavemente al entrar en pantalla (respeta prefers-reduced-motion).
export function Reveal({ children, className = "", delay = 0, zoom = false }: { children: ReactNode; className?: string; delay?: number; zoom?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(() => typeof IntersectionObserver === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const el = ref.current;
    if (on || !el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, [on]);
  return (
    <div ref={ref} style={{ transitionDelay: on ? `${delay}ms` : "0ms" }}
      className={`transition duration-700 ease-out ${on ? "translate-y-0 scale-100 opacity-100" : `translate-y-8 opacity-0 ${zoom ? "scale-95" : ""}`} ${className}`}>{children}</div>
  );
}

export function Logo({ onClick, compact }: { onClick?: () => void; compact?: boolean }) {
  return (
    <button onClick={onClick} className="flex min-h-11 min-w-0 items-center gap-2.5 text-left cursor-pointer sm:gap-3" aria-label="Wolf Studio · Wolf PH, inicio">
      <LogoMark />
      <span className={`leading-tight ${compact ? "hidden sm:block" : ""}`}>
        <span className="block font-serif text-base font-semibold sm:text-lg">Wolf Studio · Wolf PH</span>
      </span>
    </button>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-deep pb-28 md:pb-0">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <LogoMark size="size-16" />
          <div>
          <p className="font-serif text-xl font-semibold">Wolf Studio · Wolf PH · Melipilla, Región Metropolitana, Chile</p>
          <p className="mt-1 text-sm text-fog">{ADDRESS} · {EMAIL}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <a className="inline-flex min-h-11 items-center gap-1.5 font-medium text-fog hover:text-white" href="https://instagram.com/xwolf.ph" target="_blank" rel="noreferrer"><Icon name="ig" size={14} />@xwolf.ph (Wolf PH)</a>
          <a className="inline-flex min-h-11 items-center gap-1.5 font-medium text-fog hover:text-white" href="https://instagram.com/wolf.studio.cl" target="_blank" rel="noreferrer"><Icon name="ig" size={14} />@wolf.studio.cl (Wolf Studio)</a>
          <a className="inline-flex min-h-11 items-center gap-1.5 text-fog hover:text-white" href={TIKTOK} target="_blank" rel="noreferrer"><Icon name="tt" size={14} />TikTok</a>
          <a className="inline-flex min-h-11 items-center gap-1.5 hover:text-white" href={WA} target="_blank" rel="noreferrer"><Icon name="wa" size={14} />WhatsApp</a>
        </div>
      </div>
    </footer>
  );
}

export function SubHeader({ onBack, onBook, onHome }: { onBack: () => void; onBook?: () => void; onHome: () => void }) {
  return (
    <header className="sticky top-0 z-40 bg-ink/80 backdrop-blur">
      <div className="mx-auto grid h-[var(--header-h)] max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 sm:px-5">
        <button onClick={onBack} className="flex min-h-11 items-center gap-2 justify-self-start text-sm text-stone cursor-pointer hover:text-white">
          <Icon name="arrow" /><span className="hidden sm:inline">Volver al portafolio</span><span className="sm:hidden">Volver</span>
        </button>
        <Logo onClick={onHome} compact />
        <div className="flex gap-2 justify-self-end">
          <a href={WA} target="_blank" rel="noreferrer" className={`${btnStone} !px-4 !py-2`} aria-label="WhatsApp"><Icon name="wa" /><span className="hidden sm:inline">WhatsApp</span></a>
          {onBook && <button onClick={onBook} className={`${btnGold} !px-4 !py-2 hidden sm:inline-flex`}>Agendar sesión</button>}
        </div>
      </div>
    </header>
  );
}

type MenuProps = { onSection: (s: string) => void; onBook: () => void };

// Menú para pantallas bajo 1024 px. Se cierra con X, Esc o al tocar un link.
export function MobileMenu({ onSection, onBook }: MenuProps) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  const item = "flex min-h-12 w-full items-center rounded-xl px-4 text-left text-base text-stone cursor-pointer hover:bg-card hover:text-white";
  const pick = (fn: () => void) => () => { setOpen(false); fn(); };
  return (
    <div className="lg:hidden">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="menu-movil"
        aria-label={open ? "Cerrar menú" : "Abrir menú"}
        className="grid size-11 place-items-center rounded-full bg-white/10 text-stone cursor-pointer hover:text-white">
        <Icon name={open ? "close" : "menu"} size={20} />
      </button>
      {open && (
        <nav id="menu-movil" aria-label="Menú principal" className="absolute inset-x-0 top-full border-b border-white/10 bg-ink px-5 pt-3 pb-5">
          <button className={item} onClick={pick(() => onSection("portafolio"))}>Portafolio</button>
          <button className={item} onClick={pick(() => onSection("sobre-mi"))}>Sobre mí</button>
          <button className={item} onClick={pick(() => onSection("backstage"))}>Backstage</button>
          <button className={item} onClick={pick(() => onSection("servicios"))}>Planes y servicios</button>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <button className={`${btnGold} w-full`} onClick={pick(onBook)}><Icon name="cal" />Agendar sesión</button>
            <a className={`${btnStone} w-full`} href={WA} target="_blank" rel="noreferrer" onClick={() => setOpen(false)}><Icon name="wa" />Cotizar por WhatsApp</a>
          </div>
        </nav>
      )}
    </div>
  );
}
