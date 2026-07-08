export interface Categoria {
  id_categoria: number;
  nombre_categoria: string;
  descripcion?: string;
  activo: boolean;
}

export interface EstadoTicket {
  id_estado: number;
  nombre_estado: string;
  es_estado_final: boolean;
}

export interface PrioridadTicket {
  id_prioridad: number;
  nombre_prioridad: string;
  tiempo_sla_horas: number;
}

export interface CreateTicketDto {
  titulo: string;
  descripcion: string;
  ubicacion_texto: string;
  ids_categorias: number[];
  id_prioridad: number;
  id_estado: number;
}

export interface Ticket {
  id_ticket: number;
  uuid_ticket: string;
  titulo: string;
  descripcion: string;
  ubicacion_texto: string;
  fecha_creacion: string;
  estado: EstadoTicket;
  prioridad: PrioridadTicket;
  creador: {
    uuid_usuario: string;
    nombre: string;
    apellido: string;
    email?: string;
  };
  categorias_ticket: {
    categoria: Categoria;
  }[];
}
