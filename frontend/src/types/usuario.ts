export interface Usuario {
  uuid: string;
  nombre: string;
  apellido: string;
  email: string;
  telefono: string | null;
  activo: boolean;
  fecha_registro: string;
  fecha_actualizacion: string;
  rol: { id_rol: number; nombre_rol: string };
  categorias: { nombre: string }[];
}

export interface PaginatedUsuarios {
  data: Usuario[];
  total: number;
  page: number;
  limit: number;
}
