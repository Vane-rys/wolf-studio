import { useEffect, useRef } from "react";
import type { Foto } from "./data";
import { Icon } from "./ui";

type Props = { photos: Foto[]; index: number; onIndex: (i: number) => void; onClose: () => void };

export default function Lightbox({ photos, index, onIndex, onClose }: Props) {
  const n = photos.length;
  const touch = useRef<number | null>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const prev = () => onIndex((index - 1 + n) % n);
  const next = () => onIndex((index + 1) % n);

  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus();
    return () => { document.body.style.overflow = overflow; };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab") { // atrapa el foco dentro del diálogo
        const f = Array.from(dialog.current?.querySelectorAll<HTMLElement>("button") ?? []);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || !dialog.current?.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && (document.activeElement === last || !dialog.current?.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
      } else if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") onIndex((index - 1 + n) % n);
      else if (e.key === "ArrowRight") onIndex((index + 1) % n);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, n, onClose, onIndex]);

  const p = photos[index];
  const nav = "absolute top-1/2 z-10 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white cursor-pointer hover:bg-black/80";
  return (
    <div ref={dialog} role="dialog" aria-modal="true" aria-label="Galería de fotos" className="fixed inset-0 z-[70] bg-deep"
      onClick={onClose}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touch.current === null) return;
        const dx = e.changedTouches[0].clientX - touch.current; touch.current = null;
        if (Math.abs(dx) > 50) (dx < 0 ? next : prev)();
      }}>
      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-4 py-3">
        <p className="text-sm font-medium tracking-wide text-stone" aria-live="polite">{index + 1} de {n}</p>
        <button ref={closeBtn} onClick={(e) => { e.stopPropagation(); onClose(); }} aria-label="Cerrar galería"
          className="grid size-11 place-items-center rounded-full bg-black/60 text-white cursor-pointer hover:bg-black/80"><Icon name="close" size={20} /></button>
      </div>
      <div className="flex size-full items-center justify-center px-2 pt-16 pb-6 sm:px-20">
        <img key={p.src + index} src={p.src} alt={p.alt} onClick={(e) => e.stopPropagation()} draggable={false}
          className="max-h-full max-w-full select-none object-contain" />
      </div>
      <button onClick={(e) => { e.stopPropagation(); prev(); }} aria-label="Foto anterior" className={`${nav} left-2 sm:left-4`}><span className="rotate-180"><Icon name="right" size={20} /></span></button>
      <button onClick={(e) => { e.stopPropagation(); next(); }} aria-label="Foto siguiente" className={`${nav} right-2 sm:right-4`}><Icon name="right" size={20} /></button>
    </div>
  );
}
