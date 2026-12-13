import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

// Protección básica de fotos y videos: sin menú de clic derecho ni arrastre.
// No impide una captura de pantalla, solo la descarga casual.
const esMedio = (t: EventTarget | null) => t instanceof HTMLImageElement || t instanceof HTMLVideoElement;
document.addEventListener("contextmenu", (e) => { if (esMedio(e.target)) e.preventDefault(); });
document.addEventListener("dragstart", (e) => { if (esMedio(e.target)) e.preventDefault(); });

// Analítica de Cloudflare (opcional): se activa solo si existe VITE_CF_BEACON.
const beacon = import.meta.env.VITE_CF_BEACON;
if (beacon) {
  const s = document.createElement("script");
  s.defer = true;
  s.src = "https://static.cloudflareinsights.com/beacon.min.js";
  s.setAttribute("data-cf-beacon", JSON.stringify({ token: beacon }));
  document.head.appendChild(s);
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
