import { useQuery } from '@tanstack/react-query';
import { ticketService } from '../services/ticketService';

/**
 * Cuenta los tickets "activos": los que no están en un estado final
 * (p. ej. Finalizado). Reutiliza la misma query que /tickets, así el
 * dashboard y la página de tickets comparten la caché y no se pega
 * dos veces al backend.
 */
export function useTicketsActivosCount() {
  return useQuery({
    queryKey: ['tickets'],
    queryFn: () => ticketService.getTickets(),
    select: (tickets) => tickets.filter((t) => !t.estado.es_estado_final).length,
  });
}
