export interface TicketEstado {
  id_estado: number;
  nombre_estado: string;
  es_estado_final: boolean;
}
export type EstadoTicket = TicketEstado;

export interface TicketPrioridad {
  id_prioridad: number;
  nombre_prioridad: string;
  tiempo_sla_horas: number;
}
export type PrioridadTicket = TicketPrioridad;

export interface TicketCategoria {
  id_categoria: number;
  nombre_categoria: string;
  descripcion: string | null;
  activo: boolean;
}
export type Categoria = TicketCategoria;

export interface CreateTicketDto {
  titulo: string;
  descripcion: string;
  id_ubicacion: number;
  ids_categorias: number[];
  id_prioridad: number;
  id_estado: number;
}

export interface TicketCategoriaRel {
  id_categorias_ticket: number;
  id_categoria: number;
  id_ticket: number;
  categoria: TicketCategoria;
}

export interface TicketCreador {
  uuid_usuario: string;
  nombre: string;
  apellido: string;
  email?: string;
}

export interface AsignacionTicket {
  id_asignacion_ticket: number;
  id_ticket: number;
  id_tecnico: number;
  estado_asignacion: string;
  tecnico: {
    id_usuario: number;
    uuid_usuario: string;
    nombre: string;
    apellido: string;
  };
}

export interface Evidencia {
  id_evidencia: number;
  uuid_evidencia: string;
  url_archivo: string;
  tipo_evidencia: string;
  fecha_subida: string;
  usuario: {
    nombre: string;
    apellido: string;
  };
}

export interface TicketUbicacion {
  id_ubicacion: number;
  nombre: string;
}

export interface Ticket {
  id_ticket: number;
  uuid_ticket: string;
  id_estado: number;
  id_prioridad: number;
  id_creador: number;
  titulo: string;
  descripcion: string;
  ubicacion_texto: string | null;
  id_ubicacion: number | null;
  ubicacion: TicketUbicacion | null;
  latitud: string | null;
  longitud: string | null;
  fecha_creacion: string;
  fecha_actualizacion: string;
  fecha_cierre: string | null;
  fecha_vencimiento_sla: string | null;
  estado: TicketEstado;
  prioridad: TicketPrioridad;
  categorias_ticket: TicketCategoriaRel[];
  creador: TicketCreador;
  historial?: HistorialTicket[];
  asignaciones?: AsignacionTicket[];
  evidencias?: Evidencia[];
  validacion_cierre?: {
    id_validacion: number;
    uuid_validacion_cierre: string;
    es_aprobado: boolean;
    comentario_cierre: string | null;
    fecha_validacion: string;
    usuario_validador: {
      uuid_usuario: string;
      nombre: string;
      apellido: string;
    };
  } | null;
}

export interface HistorialTicket {
  id_historial_ticket: number;
  uuid_historial_ticket: string;
  id_ticket: number;
  id_usuario_accion: number;
  accion: string;
  valor_anterior: string | null;
  valor_nuevo: string | null;
  fecha_cambio: string;
  usuario_accion: {
    nombre: string;
    apellido: string;
  };
}

export interface UpdateTicketStatusDto {
  id_estado: number;
  comentario_cierre?: string;
}
