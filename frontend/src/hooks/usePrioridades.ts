import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ticketService } from '../services/ticketService';

export function usePrioridades() {
  return useQuery({
    queryKey: ['prioridades'],
    queryFn: ticketService.getPrioridades,
  });
}

export function useCreatePrioridad() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      nombre_prioridad: string;
      tiempo_sla_horas: number;
    }) => ticketService.createPrioridad(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prioridades'] });
    },
  });
}

export function useUpdatePrioridad() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: { nombre_prioridad?: string; tiempo_sla_horas?: number };
    }) => ticketService.updatePrioridad(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prioridades'] });
    },
  });
}
