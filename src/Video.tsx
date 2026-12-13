import { useEffect, useRef, useState } from "react";
import { isInstagram, type Video } from "./data";
import { Icon, btnStone } from "./ui";

// Tarjeta vertical (9:16) con ícono de play que abre el visor.
export function VideoTile({ v, onOpen, label, className = "" }: { v: Video; onOpen: (v: Video) => void; label?: string; className?: string }) {
  return (
    <button type="button" onClick={() => onOpen(v)} aria-label={`Reproducir: ${v.titulo}`}
      className={`group relative block w-full overflow-hidden rounded-2xl bg-deep text-left cursor-pointer ${className}`}>
      <img src={v.poster} alt="" loading="lazy" className="aspect-[9/16] w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
      <span className="absolute inset-0 grid place-items-center bg-black/30">
        <span className="grid size-14 place-items-center rounded-full bg-black/60 text-white ring-1 ring-white/60"><Icon name="play" size={22} /></span>
      </span>
      {label && <span className="absolute inset-x-0 bottom-0 bg-black/55 px-3 py-2 text-xs font-medium text-white">{label}</span>}
    </button>
  );
}

// Visor propio sobre fondo #1E1E1E: reproduce sin salir del sitio. Si el video es de Instagram, ofrece abrirlo allá.
export function VideoViewer({ v, onClose }: { v: Video; onClose: () => void }) {
  const [broken, setBroken] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const insta = isInstagram(v.url);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
      if (e.key === "Tab") { // atrapa el foco dentro del visor
        const f = Array.from(dialog.current?.querySelectorAll<HTMLElement>("button, a[href], video[controls]") ?? []);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1], cur = document.activeElement;
        if (e.shiftKey && cur === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && cur === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = overflow; opener?.focus?.(); };
  }, []);

  return (
    <div ref={dialog} role="dialog" aria-modal="true" aria-label={v.titulo} onClick={onClose} className="fixed inset-0 z-[70] flex flex-col bg-deep">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <p className="min-w-0 truncate text-sm font-medium text-stone">{v.titulo}</p>
        <button ref={closeBtn} onClick={onClose} aria-label="Cerrar video" className="grid size-11 shrink-0 place-items-center rounded-full bg-black/60 text-white cursor-pointer hover:bg-black/80"><Icon name="close" size={20} /></button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 px-4 pb-6">
        <div onClick={(e) => e.stopPropagation()} className="relative aspect-[9/16] max-h-full max-w-full overflow-hidden rounded-2xl bg-black" style={{ height: "min(100%, 80vh)" }}>
          {!insta && !broken ? (
            <video src={v.url} poster={v.poster} controls controlsList="nodownload noremoteplayback" disablePictureInPicture autoPlay playsInline onError={() => setBroken(true)} className="size-full object-contain" />
          ) : (
            <>
              <img src={v.poster} alt="" className="size-full object-cover opacity-60" />
              <p className="absolute inset-x-0 bottom-0 p-4 text-center text-sm text-stone">
                {insta ? "Este video está en Instagram." : "Este video estará disponible pronto."}
              </p>
            </>
          )}
        </div>
        {insta && (
          <a href={v.url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className={btnStone}><Icon name="ig" />Ver en Instagram</a>
        )}
      </div>
    </div>
  );
}
