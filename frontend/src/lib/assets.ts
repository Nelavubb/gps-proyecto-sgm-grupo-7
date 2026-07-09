// Los archivos estáticos (evidencias) se sirven BAJO /api/uploads, junto a la API,
// para que en el servidor pasen por el mismo proxy inverso que enruta /api/* al
// backend. Por eso la base es VITE_API_URL tal cual (que ya incluye /api) y NO se
// le quita nada. En BD se guarda la ruta relativa /uploads/abc.webp, así que
// resulta <VITE_API_URL>/uploads/abc.webp. Funciona igual en local y en servidor.
const API_URL: string = import.meta.env.VITE_API_URL ?? '';

export const ASSET_BASE = API_URL.replace(/\/$/, '');

/** Convierte una ruta relativa de archivo (/uploads/x.webp) en URL absoluta. */
export function assetUrl(path: string | null | undefined): string {
  if (!path) return '';
  // Si ya es una URL absoluta (ej. almacenamiento en la nube), se usa tal cual.
  if (/^https?:\/\//i.test(path)) return path;
  return `${ASSET_BASE}${path.startsWith('/') ? '' : '/'}${path}`;
}
