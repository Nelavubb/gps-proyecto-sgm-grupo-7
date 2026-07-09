import { useQuery } from '@tanstack/react-query';
import { ticketService } from '../services/ticketService';

export interface FechaCount {
  fecha: string; // YYYY-MM (clave del mes)
  label: string; // Mes abreviado (para el eje X)
  count: number;
}

const MESES = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

// Clave de mes en hora local (no UTC).
function claveMes(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Cantidad de tickets creados por MES en los últimos `meses` meses (por defecto
 * 6). Reutiliza la query ['tickets'] compartida y respeta el filtro por rol.
 * Rellena con 0 los meses sin tickets para que la tendencia sea continua.
 */
export function useTicketsPorFecha(meses = 6) {
  return useQuery({
    queryKey: ['tickets'],
    queryFn: () => ticketService.getTickets(),
    select: (tickets): FechaCount[] => {
      const conteo = new Map<string, number>();
      for (const t of tickets) {
        const key = claveMes(new Date(t.fecha_creacion));
        conteo.set(key, (conteo.get(key) ?? 0) + 1);
      }

      const result: FechaCount[] = [];
      const hoy = new Date();
      for (let i = meses - 1; i >= 0; i--) {
        // new Date(año, mes - i, 1) maneja bien el cambio de año.
        const d = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
        const fecha = claveMes(d);
        result.push({ fecha, label: MESES[d.getMonth()], count: conteo.get(fecha) ?? 0 });
      }
      return result;
    },
  });
}
