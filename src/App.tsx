import { useCallback, useEffect, useRef, useState } from "react";
import Home from "./Home";
import Detail from "./Detail";
import Booking, { type Request } from "./Booking";
import Done from "./Done";
import List from "./List";
import { planOptions } from "./data";

type Line = "evento" | "estudio";
type Route =
  | { name: "home"; section?: string }
  | { name: "detail"; id: string }
  | { name: "list"; line: Line }
  | { name: "book"; plan?: string }
  | { name: "done" };

// Rutas por hash: #/, #/portafolio, #/sobre-mi, #/servicios, #/portafolio/:id, #/listado/:linea, #/agendar, #/confirmacion
function parse(hash: string): Route {
  const p = hash.replace(/^#/, "").replace(/\/+$/, "") || "/";
  const [, a, b] = p.split("/");
  if (!a) return { name: "home" };
  if (["portafolio", "sobre-mi", "servicios", "backstage"].includes(a) && !b) return { name: "home", section: a };
  if (a === "portafolio" && b) return { name: "detail", id: b };
  if (a === "listado" && (b === "evento" || b === "estudio")) return { name: "list", line: b };
  if (a === "agendar") return { name: "book", plan: planOptions.some((o) => o.slug === b) ? b : undefined };
  if (a === "confirmacion") return { name: "done" };
  return { name: "home" };
}

export default function App() {
  const [route, setRoute] = useState<Route>(() => parse(window.location.hash));
  const [request, setRequest] = useState<Request | null>(null);
  const scrolls = useRef<Record<number, number>>({});
  const restore = useRef<number | null>(null);

  useEffect(() => {
    if (history.state?.i === undefined) history.replaceState({ i: 0 }, "");
    const onPop = (e: PopStateEvent) => {
      restore.current = scrolls.current[e.state?.i ?? 0] ?? null;
      setRoute(parse(window.location.hash));
    };
    const onHash = () => setRoute(parse(window.location.hash));
    window.addEventListener("popstate", onPop);
    window.addEventListener("hashchange", onHash);
    return () => { window.removeEventListener("popstate", onPop); window.removeEventListener("hashchange", onHash); };
  }, []);

  useEffect(() => {
    if (restore.current !== null) { window.scrollTo({ top: restore.current }); restore.current = null; return; }
    if (route.name === "home" && route.section) document.getElementById(route.section)?.scrollIntoView();
    else window.scrollTo({ top: 0 });
  }, [route]);

  const go = useCallback((path: string) => {
    const i = history.state?.i ?? 0;
    scrolls.current[i] = window.scrollY;
    history.pushState({ i: i + 1 }, "", "#" + path);
    setRoute(parse(path));
  }, []);

  // Vuelve a la vista anterior real; si se entró directo por un link, va al inicio.
  const back = useCallback(() => {
    if ((history.state?.i ?? 0) > 0) history.back();
    else { history.replaceState({ i: 0 }, "", "#/"); setRoute({ name: "home" }); }
  }, []);

  const home = () => go("/");
  const book = (plan?: unknown) => go("/agendar" + (typeof plan === "string" ? "/" + plan : ""));
  const detail = (id: string) => go("/portafolio/" + id);

  if (route.name === "list") return <List line={route.line} onOpen={detail} onBack={back} onBook={book} onHome={home} onPortfolio={() => go("/portafolio")} />;
  if (route.name === "detail") return <Detail id={route.id} onSelect={detail} onBack={back} onBook={book} onHome={home} onList={(line) => go("/listado/" + line)} onPortfolio={() => go("/portafolio")} />;
  if (route.name === "book") return <Booking key={route.plan ?? "sin-plan"} plan={route.plan} onBack={back} onHome={home} onDone={(r) => { setRequest(r); go("/confirmacion"); }} />;
  if (route.name === "done") {
    if (!request) return <Booking onBack={back} onHome={home} onDone={(r) => { setRequest(r); go("/confirmacion"); }} />;
    return <Done r={request} onBack={back} onHome={home} />;
  }
  return <Home onMore={(line) => go("/listado/" + line)} onOpen={detail} onBook={book} onSection={(s) => go("/" + s)} />;
}
