import { useQuery } from '@tanstack/react-query';
import { ticketService } from '../services/ticketService';

export interface EstadoCount {
  estado: string;
  count: number;
}

/**
 * Agrupa los tickets por su estado y devuelve la cantidad de cada uno.
 * Reutiliza la query ['tickets'], así comparte caché con /tickets y el
 * resto del dashboard (y respeta el filtrado por rol del backend).
 */
export function useTicketsPorEstado() {
  return useQuery({
    queryKey: ['tickets'],
    queryFn: () => ticketService.getTickets(),
    select: (tickets): EstadoCount[] => {
      const conteo = new Map<string, number>();
      for (const t of tickets) {
        const estado = t.estado.nombre_estado;
        conteo.set(estado, (conteo.get(estado) ?? 0) + 1);
      }
      return Array.from(conteo, ([estado, count]) => ({ estado, count }));
    },
  });
}
