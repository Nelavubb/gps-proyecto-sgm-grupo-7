import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Carpeta física donde se guardan las evidencias (fotos/videos).
 * process.cwd() es /app/backend dentro del contenedor (el compose hace `cd /app/backend`),
 * así que esto resuelve a ./backend/uploads en el host gracias al bind mount `.:/app`.
 * Al vivir en el host, los archivos SOBREVIVEN a `docker compose down -v`.
 */
export const UPLOADS_DIR = join(process.cwd(), 'uploads');

/** Prefijo público bajo el que se sirven los archivos (ej. /uploads/abc.jpg). */
export const UPLOADS_PUBLIC_PREFIX = '/uploads';

/** Crea la carpeta de uploads si no existe (se llama al arrancar y antes de escribir). */
export function ensureUploadsDir(): void {
  if (!existsSync(UPLOADS_DIR)) {
    mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

/**
 * Forma mínima de un archivo subido por multer (memoryStorage).
 * Definimos nuestra propia interfaz para NO depender de @types/multer.
 */
export interface ArchivoSubido {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}
