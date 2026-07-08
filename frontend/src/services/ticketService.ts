import { api } from '../lib/axios';
import type { CreateTicketDto, EstadoTicket, PrioridadTicket, Categoria, Ticket } from '../types/ticket';

export const ticketService = {
  createTicket: async (data: CreateTicketDto) => {
    const response = await api.post('/tickets', data);
    return response.data;
  },

  getTickets: async (): Promise<Ticket[]> => {
    const response = await api.get('/tickets');
    return response.data;
  },

  getPrioridades: async (): Promise<PrioridadTicket[]> => {
    const response = await api.get('/tickets/prioridades');
    return response.data;
  },

  getEstados: async (): Promise<EstadoTicket[]> => {
    const response = await api.get('/tickets/estados');
    return response.data;
  },

  getCategorias: async (): Promise<Categoria[]> => {
    const response = await api.get('/categorias');
    return response.data;
  },
};
