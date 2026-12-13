# Sitio Wolf Studio · Wolf PH

Sitio estático (React + Vite + Tailwind). Se publica gratis en Cloudflare Pages.

## Publicar por primera vez

1. Crea un repositorio en GitHub (puede ser privado) y sube esta carpeta completa.
   Desde GitHub Desktop: File > Add local repository > elegir esta carpeta > Publish.
2. Entra a dash.cloudflare.com > Workers & Pages > Create > Pages > Connect to Git.
3. Elige el repositorio y configura:
   - Framework preset: **Vite**
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Variable de entorno (opcional): `VITE_AGENDA_API` = URL de la agenda (ver abajo)
4. Save and Deploy. En 1 o 2 minutos queda en `https://<nombre>.pages.dev`.
5. Dominio propio (.cl): en el proyecto de Pages > Custom domains > Set up a domain.

Cada vez que se sube un cambio a GitHub, Cloudflare vuelve a publicar solo.

## Agenda en línea

- **Sin `VITE_AGENDA_API`:** el formulario funciona igual, pero al enviar abre WhatsApp con
  todos los datos y la persona manda ahí su comprobante. No se reserva nada automáticamente.
- **Con `VITE_AGENDA_API`:** la reserva queda en el Google Calendar de Aldo, el comprobante en
  Drive y llegan los correos. La instalación del sistema está en `agenda/LEEME.md`.
  Después de instalarlo, pega la URL `/exec` en la variable de Cloudflare y vuelve a publicar
  (Deployments > Retry deployment).

## Cambiar contenido

Todo el contenido editable está en `src/data.ts`:

- Datos de contacto: arriba del archivo.
- Sesiones del portafolio: lista `filas`. Cada sesión tiene `id`, `marca` (Wolf PH o Wolf Studio),
  título, categoría, lugar, descripción, entrega, portada y fotos.
- Planes y precios: lista `plans`. Precios "Desde" por plan; extras en `Home.tsx` (busca "Extras:").
- Testimonios y videos de backstage.

### Fotos reales

1. Crea la carpeta `public/fotos/<id-de-la-sesion>/` y pon las fotos como `01.jpg`, `02.jpg`...
   (JPG, lado largo de 2000 px, calidad 80, menos de 600 KB cada una).
2. En `src/data.ts`, en esa sesión cambia `fotos: fotos(10, ...)` por
   `fotos: carpeta("<id>", 10, "Descripción breve de las fotos")` y `portada: "/fotos/<id>/01.jpg"`.

### Videos de backstage

Archivos MP4 verticales 9:16 en `public/video/` (máximo 1080 x 1920, idealmente menos de 15 MB).
Los nombres que espera el sitio: `como-es-una-sesion.mp4`, `backstage-pauli.mp4`,
`backstage-adriana.mp4`, `backstage-cosplay.mp4`. Un video también puede ser un link de Instagram.

## Probar en el computador

```
npm install
npm run dev
```


## Fotos y videos reales
- Fotos: public/fotos/<sesion>/01.webp, 02.webp... Los tamaños están en src/fotos.ts (se genera al agregar fotos).
- Sesiones y su orden: src/data.ts, arreglo "filas". La foto de portada se elige con el número del tercer dato de galeria().
- "publicada: no" oculta una sesión del sitio sin borrarla.
- Videos: public/video/backstage-01.mp4 a 06, cada uno con su poster .webp.
