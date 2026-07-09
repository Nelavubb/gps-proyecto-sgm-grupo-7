import { useQuery } from '@tanstack/react-query';
import { ticketService } from '../services/ticketService';

export function usePrioridades() {
  return useQuery({
    queryKey: ['prioridades'],
    queryFn: ticketService.getPrioridades,
  });
}
