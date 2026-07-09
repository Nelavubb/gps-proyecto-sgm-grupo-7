import { api } from '../lib/axios';
import type { CreateTicketDto, EstadoTicket, PrioridadTicket, Categoria, Ticket, UpdateTicketStatusDto } from '../types/ticket';

export const ticketService = {
  createTicket: async (data: CreateTicketDto) => {
    const response = await api.post('/tickets', data);
    return response.data;
  },

  getTickets: async (): Promise<Ticket[]> => {
    const response = await api.get('/tickets');
    return response.data;
  },

  getTicketByUuid: async (uuid: string): Promise<Ticket> => {
    const response = await api.get(`/tickets/${uuid}`);
    return response.data;
  },

  updateTicketStatus: async (uuid: string, data: UpdateTicketStatusDto): Promise<Ticket> => {
    const response = await api.patch(`/tickets/${uuid}/estado`, data);
    return response.data;
  },

  updatePriority: async (uuid: string, data: { id_prioridad: number }): Promise<Ticket> => {
    const response = await api.patch(`/tickets/${uuid}/priority`, data);
    return response.data;
  },

  updateCategory: async (uuid: string, data: { ids_categorias: number[] }): Promise<Ticket> => {
    const response = await api.patch(`/tickets/${uuid}/categoria`, data);
    return response.data;
  },

  assignTecnico: async (uuid: string, data: { uuid_tecnico: string }): Promise<Ticket> => {
    const response = await api.post(`/tickets/${uuid}/asignar`, data);
    return response.data;
  },


  getPrioridades: async (): Promise<PrioridadTicket[]> => {
    const response = await api.get('/tickets/prioridades');
    return response.data;
  },

  createPrioridad: async (payload: {
    nombre_prioridad: string;
    tiempo_sla_horas: number;
  }): Promise<PrioridadTicket> => {
    const { data } = await api.post('/tickets/prioridades', payload);
    return data;
  },

  updatePrioridad: async (
    id: number,
    payload: { nombre_prioridad?: string; tiempo_sla_horas?: number },
  ): Promise<PrioridadTicket> => {
    const { data } = await api.patch(`/tickets/prioridades/${id}`, payload);
    return data;
  },

  getEstados: async (): Promise<EstadoTicket[]> => {
    const response = await api.get('/tickets/estados');
    return response.data;
  },

  getCategorias: async (): Promise<Categoria[]> => {
    const response = await api.get('/categorias');
    return response.data;
  },

  // Sube una o varias fotos/videos a un ticket ya creado (campo "archivos").
  uploadEvidencias: async (uuid: string, archivos: File[]) => {
    const formData = new FormData();
    archivos.forEach((archivo) => formData.append('archivos', archivo));
    const response = await api.post(`/tickets/${uuid}/evidencias`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },
};
