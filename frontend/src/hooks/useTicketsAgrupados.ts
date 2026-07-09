import { useQuery } from '@tanstack/react-query';
import { ticketService } from '../services/ticketService';

export interface ConteoItem {
  nombre: string;
  count: number;
}

// Reutilizan la query ['tickets'] compartida (respetan el filtro por rol) y
// devuelven la lista ordenada de mayor a menor cantidad.
function ordenar(conteo: Map<string, number>): ConteoItem[] {
  return Array.from(conteo, ([nombre, count]) => ({ nombre, count })).sort(
    (a, b) => b.count - a.count,
  );
}

/**
 * Cantidad de tickets por categoría. Un ticket cuenta para CADA una de sus
 * categorías (relación N:M), así que la suma puede superar el total de tickets.
 */
export function useTicketsPorCategoria() {
  return useQuery({
    queryKey: ['tickets'],
    queryFn: () => ticketService.getTickets(),
    select: (tickets): ConteoItem[] => {
      const conteo = new Map<string, number>();
      for (const t of tickets) {
        for (const ct of t.categorias_ticket) {
          const nombre = ct.categoria.nombre_categoria;
          conteo.set(nombre, (conteo.get(nombre) ?? 0) + 1);
        }
      }
      return ordenar(conteo);
    },
  });
}

/** Cantidad de tickets por ubicación (los sin ubicación se agrupan aparte). */
export function useTicketsPorUbicacion() {
  return useQuery({
    queryKey: ['tickets'],
    queryFn: () => ticketService.getTickets(),
    select: (tickets): ConteoItem[] => {
      const conteo = new Map<string, number>();
      for (const t of tickets) {
        const nombre =
          t.ubicacion?.nombre ?? t.ubicacion_texto ?? 'Sin ubicación';
        conteo.set(nombre, (conteo.get(nombre) ?? 0) + 1);
      }
      return ordenar(conteo);
    },
  });
}
