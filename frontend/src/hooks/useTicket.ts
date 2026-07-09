import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ticketService } from '../services/ticketService';
import type { UpdateTicketStatusDto } from '../types/ticket';

export function useTicket(uuid: string) {
  return useQuery({
    queryKey: ['ticket', uuid],
    queryFn: () => ticketService.getTicketByUuid(uuid),
    enabled: !!uuid,
  });
}

export function useUpdateTicketStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ uuid, data }: { uuid: string; data: UpdateTicketStatusDto }) =>
      ticketService.updateTicketStatus(uuid, data),
    onSuccess: (_, variables) => {
      // Invalidate both the specific ticket and the tickets list
      queryClient.invalidateQueries({ queryKey: ['ticket', variables.uuid] });
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
    },
  });
}

export function useUpdateTicketPriority() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ uuid, data }: { uuid: string; data: { id_prioridad: number } }) =>
      ticketService.updatePriority(uuid, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['ticket', variables.uuid] });
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
    },
  });
}

export function useUpdateTicketCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ uuid, data }: { uuid: string; data: { ids_categorias: number[] } }) =>
      ticketService.updateCategory(uuid, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['ticket', variables.uuid] });
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
    },
  });
}

export function useAssignTecnico() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ uuid, data }: { uuid: string; data: { uuid_tecnico: string } }) =>
      ticketService.assignTecnico(uuid, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['ticket', variables.uuid] });
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
    },
  });
}
