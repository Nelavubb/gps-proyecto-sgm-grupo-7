export interface UsuarioCategoria {
  uuid: string;
  nombre: string;
}

export interface UsuarioRol {
  id_rol: number;
  nombre_rol: string;
}

export interface UsuarioListItem {
  uuid: string;
  nombre: string;
  apellido: string;
  email: string;
  telefono: string | null;
  activo: boolean;
  fecha_registro: string;
  fecha_actualizacion: string;
  rol: UsuarioRol;
  categorias: UsuarioCategoria[];
}

export interface UsuarioListResponse {
  data: UsuarioListItem[];
  total: number;
  page: number;
  limit: number;
}

export interface UsuarioFilters {
  q?: string;
  id_rol?: number;
  activo?: boolean;
  page?: number;
  limit?: number;
}
