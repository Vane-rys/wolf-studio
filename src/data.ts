// =====================================================================
// CONTENIDO DEL SITIO
// Todo lo que está entre [corchetes] es un dato pendiente de confirmar.
// =====================================================================

export const WA = "https://wa.me/56933110987?text=Hola%20Wolf%20Studio%2C%20quisiera%20cotizar%20una%20sesi%C3%B3n";
export const EMAIL = "aldonavarrofarias@gmail.com";
export const ADDRESS = "Ortúzar 137, Melipilla";
export const TIKTOK = "https://www.tiktok.com/@xwolf.studio.cl";

// URL del sistema de agenda (Google Apps Script, termina en /exec).
// Se configura en Cloudflare Pages como variable de entorno VITE_AGENDA_API.
// Si está vacía, el formulario envía la solicitud por WhatsApp en vez de reservar en línea.
export const AGENDA_API: string = import.meta.env.VITE_AGENDA_API ?? "";

// ---- Portafolio: filas que imitan la planilla de Google ----
export type Marca = "Wolf Studio" | "Wolf PH";
export type Foto = { src: string; ancho: number; alto: number; alt: string };
export type SesionFila = {
  id: string; marca: Marca; titulo: string; categoria: string;
  lugar?: string; descripcion?: string; entrega?: string; portada?: string; backstage?: string; enfoque?: string;
  fotos: Foto[]; publicada: "sí" | "no"; autorizada: "sí" | "no"; orden: number;
};
export type Session = SesionFila;

export const brands: Record<Marca, { line: "evento" | "estudio"; handle: string; title: string; more: string }> = {
  "Wolf PH": { line: "evento", handle: "@xwolf.ph", title: "Wolf PH · Fotografía profesional", more: "fotografía profesional" },
  "Wolf Studio": { line: "estudio", handle: "@wolf.studio.cl", title: "Wolf Studio · Sesiones en estudio", more: "sesiones en estudio" },
};
export const brandOfLine = (line: "evento" | "estudio"): Marca => (line === "evento" ? "Wolf PH" : "Wolf Studio");
export const coverOf = (s: SesionFila) => s.portada ?? s.fotos[0]?.src;
// Encuadre de la portada cuando la foto se recorta: por defecto sesgado hacia arriba, donde suele estar el rostro.
// Se puede ajustar por sesión con el campo "enfoque" (por ejemplo "50% 5%" para subir más el encuadre).
export const enfoqueOf = (s: SesionFila) => s.enfoque ?? "50% 20%";

// Fotos reales: public/fotos/<id>/01.webp, 02.webp ... (tamaños en src/fotos.ts).
// La foto de portada pasa al primer lugar de la galería; el resto sigue el orden de los archivos.
import { dims } from "./fotos";
const galeria = (id: string, alt: string, portada: number): { portada: string; fotos: Foto[] } => {
  const all: Foto[] = dims[id].map(([ancho, alto], i) => ({ src: `/fotos/${id}/${String(i + 1).padStart(2, "0")}.webp`, ancho, alto, alt: `${alt} (${i + 1} de ${dims[id].length})` }));
  const fotos = [all[portada - 1], ...all.filter((_, i) => i !== portada - 1)];
  return { portada: all[portada - 1].src, fotos };
};

const filas: SesionFila[] = [
  // ---------------- WOLF PH · FOTOGRAFÍA PROFESIONAL ----------------
  { id: "festival-juventud", marca: "Wolf PH", titulo: "Festival de la Juventud El Tabo", categoria: "Festivales", lugar: "El Tabo",
    descripcion: "Cobertura de un festival al aire libre: escenario, artistas, cosplayers y público durante todo el día.",
    entrega: "18 fotos editadas", ...galeria("festival", "Festival de la Juventud en El Tabo", 4), publicada: "sí", autorizada: "sí", orden: 1 },
  { id: "gala-danza", marca: "Wolf PH", titulo: "Gala de Danza Dance Studio Melipilla", categoria: "Danza y escenario", lugar: "Melipilla",
    descripcion: "Gala de Dance Studio Melipilla con presentaciones de distintos estilos: luces de color, humo y movimiento capturados desde el escenario.",
    entrega: "36 fotos editadas", ...galeria("gala-de-danza", "Bailarines en una gala de danza", 9), publicada: "sí", autorizada: "sí", orden: 2 },
  { id: "banda-rock", marca: "Wolf PH", titulo: "Sinergia en Vivo", categoria: "Shows en vivo", lugar: "Puente Alto",
    descripcion: "Fotografía de la banda Sinergia en un show al aire libre: el escenario, la energía del público y los momentos que pasan en un segundo.",
    entrega: "8 fotos editadas", ...galeria("banda-de-rock", "Banda de rock con overoles rojos en un show al aire libre", 4), publicada: "sí", autorizada: "sí", orden: 3 },
  { id: "cosplay-evento", marca: "Wolf PH", titulo: "Cosplay en Evento", categoria: "Eventos otaku y cosplay", lugar: "Distintos eventos",
    descripcion: "Retratos de cosplayers en eventos al aire libre, con luz natural y la personalidad de cada personaje.",
    entrega: "11 fotos editadas", ...galeria("cosplay", "Cosplayer posando en un evento al aire libre", 3), enfoque: "50% 0%", publicada: "sí", autorizada: "sí", orden: 4 },
  { id: "show-circense", marca: "Wolf PH", titulo: "Show Circense", categoria: "Shows en vivo", lugar: "Melipilla",
    descripcion: "Malabares, zancos y acrobacia aérea en un evento al aire libre.",
    entrega: "6 fotos editadas", ...galeria("show-circense", "Artista circense en un evento al aire libre", 5), publicada: "sí", autorizada: "sí", orden: 5 },
  { id: "show-artistico", marca: "Wolf PH", titulo: "Show Artístico", categoria: "Shows en vivo", lugar: "La Cisterna",
    descripcion: "Presentación artística en escenario con pantalla de fondo y bailarines.",
    entrega: "4 fotos editadas", ...galeria("show-artistico", "Cantante y bailarines en un show artístico", 1), publicada: "sí", autorizada: "sí", orden: 6 },
  { id: "deportista", marca: "Wolf PH", titulo: "Retrato de Deportista", categoria: "Retratos", lugar: "Gimnasio Jaula Bahamondes",
    descripcion: "Retratos de un deportista de artes marciales mixtas en su gimnasio, con guantes y en acción.",
    entrega: "5 fotos editadas", ...galeria("deportista", "Deportista de artes marciales mixtas con guantes", 2), publicada: "sí", autorizada: "sí", orden: 7 },
  { id: "catalogo", marca: "Wolf Studio", titulo: "Catálogo para E-commerce", categoria: "Moda y catálogo", lugar: "Estudio Melipilla",
    descripcion: "Fotografía de producto sobre modelo en fondo gris neutro, lista para tienda en línea.",
    entrega: "4 fotos editadas", ...galeria("catalogo-e-commerce", "Modelo con body para catálogo de tienda en línea", 3), publicada: "sí", autorizada: "sí", orden: 5 },
  { id: "vestidos-fiesta", marca: "Wolf PH", titulo: "Vestidos de Fiesta", categoria: "Moda y catálogo", lugar: "Casa Lamarca",
    descripcion: "Sesión de moda al aire libre con vestidos de fiesta, entre jardín, glicinas y muros de ladrillo.",
    entrega: "8 fotos editadas", ...galeria("vestidos-de-fiesta", "Modelo con vestido de fiesta en un jardín", 5), enfoque: "50% 0%", publicada: "sí", autorizada: "sí", orden: 9 },
  { id: "foto-documental", marca: "Wolf PH", titulo: "Foto Documental", categoria: "Documental", lugar: "Santiago", backstage: "/video/creacion-contenido-01.mp4",
    descripcion: "Registro documental de una manifestación en el centro de la ciudad.",
    entrega: "9 fotos editadas", ...galeria("foto-documental", "Manifestantes en una marcha en el centro de la ciudad", 1), publicada: "sí", autorizada: "sí", orden: 10 },

  { id: "constructora-malpo", marca: "Wolf PH", titulo: "Casa Piloto Constructora Malpo", categoria: "Inmobiliaria", lugar: "Casa piloto",
    descripcion: "Fotografía de arquitectura e interiores para Constructora Malpo: la fachada, el patio y cada espacio de la casa piloto, con luz natural y ambientes listos para mostrar.",
    entrega: "41 fotos editadas", ...galeria("constructora-malpo", "Casa piloto de Constructora Malpo", 2), publicada: "sí", autorizada: "sí", orden: 11 },

  // ---------------- WOLF STUDIO · ESTUDIO ----------------
  { id: "book", marca: "Wolf Studio", titulo: "Book Personal en Blanco y Negro", categoria: "Book personal", lugar: "Estudio Melipilla",
    descripcion: "Sesión Book en mi estudio, en blanco y negro, con asesoría de poses y luz suave.",
    entrega: "3 fotos editadas", ...galeria("book", "Retrato en blanco y negro de una mujer en estudio", 1), enfoque: "50% 0%", publicada: "sí", autorizada: "sí", orden: 1 },
  { id: "bailarin", marca: "Wolf Studio", titulo: "Retrato de Bailarín", categoria: "Retrato", lugar: "Estudio Melipilla",
    descripcion: "Retratos de estudio con luz dirigida y fondos limpios, pensados para portafolio personal.",
    entrega: "3 fotos editadas", ...galeria("bailarin", "Retrato de estudio de un bailarín", 2), publicada: "sí", autorizada: "sí", orden: 2 },
  { id: "embarazo", marca: "Wolf Studio", titulo: "Sesión de Embarazo", categoria: "Embarazo", lugar: "Estudio Melipilla", backstage: "/video/backstage-02.mp4",
    descripcion: "Sesión de embarazo en pareja, en mi estudio, con fondo neutro y un ambiente tranquilo.",
    entrega: "4 fotos editadas", ...galeria("embarazo", "Pareja esperando un bebé en sesión de estudio", 2), enfoque: "50% 0%", publicada: "sí", autorizada: "sí", orden: 3 },
  { id: "infantil", marca: "Wolf Studio", titulo: "Sesión Infantil", categoria: "Infantil", lugar: "Estudio Melipilla", backstage: "/video/backstage-03.mp4",
    descripcion: "Sesión infantil en estudio, con accesorios y mucho tiempo para jugar.",
    entrega: "3 fotos editadas", ...galeria("infantil", "Niña pequeña sonriendo en sesión de estudio", 2), publicada: "sí", autorizada: "sí", orden: 4 },
];

// Solo publicadas y autorizadas, ordenadas por "orden" (igual que la planilla).
export function fetchPortfolio(): Promise<SesionFila[]> {
  const rows = filas.filter((f) => f.publicada === "sí" && f.autorizada === "sí").sort((a, b) => a.orden - b.orden);
  return Promise.resolve(rows);
}

export const plans = [
  { slug: "plan-book", tag: "Sesión en estudio", kind: "agendar", name: "Plan Book", price: "Desde $60.000 CLP", meta: "60 a 90 min", cta: "Agendar Plan Book",
    items: ["Más de 40 tomas", "8 fotos digitales editadas", "Sesión privada", "Asesoría de poses", "1 a 2 cambios de vestuario", "Edición cuidada (color, luz, encuadre)", "Galería privada para selección"] },
  { slug: "experiencia-personalizada", tag: "Evento", kind: "cotizar", name: "Experiencia Personalizada", price: "Desde $100.000 CLP", meta: "temática o evento", cta: "Cotizar por WhatsApp",
    items: ["Sesión temática o evento especial", "Ambientación, accesorios y escenografía", "Experiencia personalizada", "8 fotos editadas", "Galería privada para selección"] },
  { slug: "plan-grupal", tag: "Sesión en estudio", kind: "agendar", name: "Plan Grupal", price: "Desde $85.000 CLP", meta: "60 a 75 min", cta: "Agendar Plan Grupal",
    items: ["Hasta 3 personas", "Más de 80 tomas", "10 fotos digitales editadas e individuales", "Galería privada para selección", "Persona adicional: $12.000 CLP"] },
  { slug: "grupal-extendido", tag: "Sesión en estudio", kind: "agendar", name: "Grupal Extendido", price: "Desde $120.000 CLP", meta: "90 min", cta: "Agendar Grupal Extendido",
    items: ["Hasta 5 personas", "Más de 100 tomas", "12 fotos digitales editadas", "Dirección de poses", "Galería privada para selección", "Persona adicional: $12.000 CLP"] },
];

// Cambia a true cuando haya comentarios reales de clientes (y reemplaza los textos de abajo).
export const SHOW_TESTIMONIALS = false;

export const testimonials = [
  { who: "Noemí Díaz · Book", text: "La sesión fue muy profesional y al mismo tiempo relajada. Me guiaron en cada pose y la ambientación del estudio permitió que las fotos tuvieran el resultado que esperaba. Quedé muy contenta con el resultado y lo recomiendo totalmente." },
  { who: "Valentina y Tomás · Embarazo", text: "La experiencia en Wolf Studio fue increíble. Nos sentimos súper cómodos durante toda la sesión y los detalles del estudio hicieron que cada momento fuera especial. Las fotos quedaron hermosas y capturaron exactamente lo que queríamos recordar." },
  { who: "Karín Peralta · Cumpleaños", text: "El estudio es muy acogedor. Mi hijo se sintió cómodo durante toda la sesión y los accesorios hicieron que las fotos fueran únicas y llenas de color. Nos encantó el resultado." },
];

// ---- Backstage: videos verticales 9:16 (archivos en public/video/) ----
export type Video = { id: string; titulo: string; poster: string; url: string };
export const backstageMain: Video = { id: "backstage-01", titulo: "Cómo es una sesión en Wolf Studio", poster: "/video/backstage-01-poster.webp", url: "/video/backstage-01.mp4" };
export const backstageCards: Video[] = [
  { id: "backstage-02", titulo: "Sesión de embarazo", poster: "/video/backstage-02-poster.webp", url: "/video/backstage-02.mp4" },
  { id: "backstage-03", titulo: "Sesión infantil", poster: "/video/backstage-03-poster.webp", url: "/video/backstage-03.mp4" },
  { id: "backstage-04", titulo: "Sesión de retrato", poster: "/video/backstage-04-poster.webp", url: "/video/backstage-04.mp4" },
  { id: "backstage-05", titulo: "Sesión grupal", poster: "/video/backstage-05-poster.webp", url: "/video/backstage-05.mp4" },
  { id: "backstage-06", titulo: "Sesión en estudio", poster: "/video/backstage-06-poster.webp", url: "/video/backstage-06.mp4" },
];
export const isInstagram = (url: string) => /instagram\.com/.test(url);

export const waLink = (text: string) => `https://wa.me/56933110987?text=${encodeURIComponent(text)}`;

// ---- Agendamiento ----
export const blocks = ["09:00", "10:30", "15:00", "16:30", "18:00"];
const pad = (n: number) => String(n).padStart(2, "0");
export const blockLabel = (b: string) => {
  const [h, m] = b.split(":").map(Number);
  const t = h * 60 + m + 90;
  return `${b} a ${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
};
export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseISO = (s: string) => new Date(s + "T12:00:00");

export type Day = { date: string; free: string[] };

// Sin sistema de agenda conectado: viernes y sábados de las próximas 8 semanas, respetando 72 horas de anticipación.
// No inventa cierres: la confirmación real la da Aldo por WhatsApp.
export function buildAvailability(now = new Date()): Day[] {
  const limit = now.getTime() + 72 * 3600 * 1000;
  const out: Day[] = [];
  for (let i = 0; i < 56; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 12);
    const wd = d.getDay();
    if (wd !== 5 && wd !== 6) continue;
    const free = blocks.filter((b) => {
      const [h, m] = b.split(":").map(Number);
      return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).getTime() >= limit;
    });
    out.push({ date: toISO(d), free });
  }
  return out;
}

type ApiDay = { date: string; slots: { id: string; available: boolean }[] };

export async function fetchAvailability(): Promise<Day[]> {
  if (!AGENDA_API) return buildAvailability();
  const res = await fetch(`${AGENDA_API}?action=availability`, { redirect: "follow" });
  const json = (await res.json()) as { ok: boolean; days?: ApiDay[] };
  if (!json.ok || !json.days) throw new Error("sin disponibilidad");
  return json.days.map((d) => ({ date: d.date, free: d.slots.filter((s) => s.available).map((s) => s.id) }));
}

export type BookingPayload = {
  name: string; wa: string; email: string; type: string; goal: string;
  date: string; slot: string; shareIG: string; bts: string; accept: boolean; signature: string;
  file: { name: string; mimeType: string; data: string }; website: string;
};
export type BookingResult = { ok: true } | { ok: false; code: string; error: string };

// Envía la reserva al sistema de agenda. text/plain evita la verificación previa (CORS) de Apps Script.
export async function sendBooking(p: BookingPayload): Promise<BookingResult> {
  const res = await fetch(AGENDA_API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(p), redirect: "follow" });
  const json = (await res.json()) as { ok: boolean; code?: string; error?: string };
  return json.ok ? { ok: true } : { ok: false, code: json.code ?? "ERROR", error: json.error ?? "No pudimos registrar tu solicitud." };
}

export const planOptions = [
  { slug: "plan-book", label: "Plan Book" },
  { slug: "plan-grupal", label: "Plan Grupal" },
  { slug: "grupal-extendido", label: "Grupal Extendido" },
  { slug: "experiencia-personalizada", label: "Experiencia Personalizada (ya cotizada)" },
];
