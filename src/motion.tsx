import { useEffect, useRef, useState, type ReactNode } from "react";

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// true cuando el elemento entra en pantalla por primera vez (o de inmediato si hay movimiento reducido).
export function useInView<T extends HTMLElement>(): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [on, setOn] = useState(() => typeof IntersectionObserver === "undefined" || reduced());
  useEffect(() => {
    const el = ref.current;
    if (on || !el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { rootMargin: "0px 0px -10% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [on]);
  return [ref, on];
}

// Ejecuta fn en cada frame de scroll/resize (una vez por frame).
function useScrollFrame(fn: () => void) {
  useEffect(() => {
    if (reduced()) return;
    let raf = 0;
    const tick = () => { raf = 0; fn(); };
    const on = () => { if (!raf) raf = requestAnimationFrame(tick); };
    fn();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}

// Barra fina de progreso de lectura en el borde superior.
export function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);
  useScrollFrame(() => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? Math.min(window.scrollY / max, 1) : 0})`;
  });
  return <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5"><div ref={bar} className="h-full origin-left scale-x-0 bg-stone" /></div>;
}

// Título cuyas palabras suben una a una desde una máscara al entrar en pantalla.
export function RevealText({ text, className = "" }: { text: string; className?: string }) {
  const [ref, on] = useInView<HTMLSpanElement>();
  const words = text.split(" ");
  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((w, i) => (
          <span key={i}>
            <span className="inline-block overflow-hidden pb-[0.15em] align-bottom">
              <span style={{ transitionDelay: `${i * 70}ms` }} className={`inline-block transition-transform duration-700 ease-out ${on ? "translate-y-0" : "translate-y-[115%]"}`}>{w}</span>
            </span>
            {i < words.length - 1 && " "}
          </span>
        ))}
      </span>
    </span>
  );
}

// Desplaza el contenido a otra velocidad que el scroll (profundidad). La caja exterior mide, la interior se mueve.
// maxFrac limita el desplazamiento a esa fracción del alto de la caja (para que una foto ampliada nunca deje huecos ni suba el recorte).
export function Parallax({ children, speed = 0.08, className = "", inner = "", maxFrac }: { children: ReactNode; speed?: number; className?: string; inner?: string; maxFrac?: number }) {
  const outer = useRef<HTMLDivElement>(null);
  const move = useRef<HTMLDivElement>(null);
  useScrollFrame(() => {
    const o = outer.current, m = move.current;
    if (!o || !m) return;
    const r = o.getBoundingClientRect();
    if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
    let y = (r.top + r.height / 2 - window.innerHeight / 2) * -speed;
    if (maxFrac !== undefined) { const lim = r.height * maxFrac; y = Math.max(-lim, Math.min(lim, y)); }
    m.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
  });
  return <div ref={outer} className={className}><div ref={move} className={`will-change-transform ${inner}`}>{children}</div></div>;
}

// Franja de texto grande que se desplaza en horizontal según el scroll.
export function ScrollMarquee({ text, reverse = false }: { text: string; reverse?: boolean }) {
  const outer = useRef<HTMLDivElement>(null);
  const move = useRef<HTMLDivElement>(null);
  useScrollFrame(() => {
    const o = outer.current, m = move.current;
    if (!o || !m) return;
    const r = o.getBoundingClientRect();
    m.style.transform = `translate3d(${((r.top + r.height / 2 - window.innerHeight / 2) * (reverse ? 0.45 : -0.45)).toFixed(1)}px, 0, 0)`;
  });
  return (
    <div ref={outer} aria-hidden="true" className="overflow-hidden py-6 select-none">
      <div ref={move} className="-ml-[20%] flex w-max gap-12 whitespace-nowrap font-serif text-7xl text-transparent will-change-transform [-webkit-text-stroke:1px_rgb(255_255_255/0.35)] md:text-9xl">
        {Array.from({ length: 5 }, (_, i) => <span key={i}>{text}</span>)}
      </div>
    </div>
  );
}
