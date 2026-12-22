import { useEffect, useState } from "react";
import { brandOfLine, brands } from "./data";
import { usePortfolio, GridSkeleton, ErrorBox, SessionCard } from "./portfolio";
import { Footer, SubHeader, btnDark } from "./ui";

type Props = { line: "evento" | "estudio"; onOpen: (id: string) => void; onBack: () => void; onBook: () => void; onHome: () => void; onPortfolio: () => void };
const PAGE = 12;

export default function List({ line, onOpen, onBack, onBook, onHome, onPortfolio }: Props) {
  const marca = brandOfLine(line);
  const b = brands[marca];
  const { status, sessions, reload } = usePortfolio();
  const [cat, setCat] = useState("Todas");
  const [shown, setShown] = useState(PAGE);
  const mine = sessions.filter((s) => s.marca === marca);
  const cats = Array.from(new Set(mine.map((s) => s.categoria)));
  const filtered = cat === "Todas" ? mine : mine.filter((s) => s.categoria === cat);
  useEffect(() => { setShown(PAGE); }, [cat]);
  useEffect(() => { if (cat !== "Todas" && !cats.includes(cat)) setCat("Todas"); }, [cats.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <SubHeader onBack={onBack} onBook={onBook} onHome={onHome} />
      <main className="mx-auto max-w-6xl px-5 py-10">
        <h1 className="text-4xl">{b.title}</h1>
        <p className="mt-2 text-xs font-medium tracking-wide text-fog">{b.handle}</p>
        <p className="mt-2 max-w-md text-sm text-fog">Todas las sesiones. Elige una para ver su galería completa.</p>

        {status === "loading" && <GridSkeleton n={6} />}
        {status === "error" && <ErrorBox onRetry={reload} />}
        {status === "ready" && mine.length === 0 && (
          <div className="mt-8 rounded-2xl border border-line bg-card p-6 text-sm text-fog">
            <p>Por ahora no hay sesiones publicadas de {marca}.</p>
            <button onClick={onPortfolio} className={`${btnDark} mt-4`}>Ver portafolio</button>
          </div>
        )}
        {status === "ready" && mine.length > 0 && (
          <>
            {cats.length >= 2 && (
              <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filtrar por categoría">
                {["Todas", ...cats].map((c) => (
                  <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)}
                    className={`min-h-11 rounded-full border px-4 text-xs font-medium tracking-wide cursor-pointer transition ${cat === c ? "border-gold bg-gold text-[#1E1E1E]" : "border-field bg-card text-stone hover:border-fog"}`}>{c}</button>
                ))}
              </div>
            )}
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.slice(0, shown).map((s) => <SessionCard key={s.id} s={s} onOpen={onOpen} />)}
            </div>
            {filtered.length > shown && (
              <div className="mt-8 text-center">
                <p className="mb-3 text-xs text-fog" aria-live="polite">Mostrando {shown} de {filtered.length}</p>
                <button onClick={() => setShown(shown + PAGE)} className={btnDark}>Cargar más</button>
              </div>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
