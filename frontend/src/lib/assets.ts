// La API se sirve en <base>/api (VITE_API_URL), pero los archivos estáticos
// (evidencias) se sirven en <base>/uploads. Por eso derivamos la base del
// backend quitando el sufijo /api. Así la misma ruta relativa guardada en la BD
// (/uploads/abc.jpg) funciona tanto en local como en el servidor sin cambios.
const API_URL: string = import.meta.env.VITE_API_URL ?? '';

export const ASSET_BASE = API_URL.replace(/\/api\/?$/, '');

/** Convierte una ruta relativa de archivo (/uploads/x.jpg) en URL absoluta. */
export function assetUrl(path: string | null | undefined): string {
  if (!path) return '';
  // Si ya es una URL absoluta (ej. almacenamiento en la nube), se usa tal cual.
  if (/^https?:\/\//i.test(path)) return path;
  return `${ASSET_BASE}${path.startsWith('/') ? '' : '/'}${path}`;
}
