import { useQuery } from '@tanstack/react-query';
import { ticketService } from '../services/ticketService';

export function useEstados() {
  return useQuery({
    queryKey: ['estados'],
    queryFn: () => ticketService.getEstados(),
  });
}
