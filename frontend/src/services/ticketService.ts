import { api } from '../lib/axios';
import type { Ticket } from '../types/ticket';

export const ticketService = {
  async getTickets(): Promise<Ticket[]> {
    const { data } = await api.get<Ticket[]>('/tickets');
    return data;
  },
};
