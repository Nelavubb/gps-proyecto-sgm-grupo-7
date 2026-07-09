export interface UsuarioCategoria {
  id: number;
  nombre: string;
}

export interface UsuarioRol {
  id_rol: number;
  nombre_rol: string;
}

export interface Usuario {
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

// Alias to avoid breaking HEAD
export type UsuarioListItem = Usuario;

export interface PaginatedUsuarios {
  data: Usuario[];
  total: number;
  page: number;
  limit: number;
}

// Alias to avoid breaking HEAD
export interface UsuarioListResponse {
  data: UsuarioListItem[];
  total: number;
  page: number;
  limit: number;
}

export interface UsuarioFilters {
  q?: string;
  id_rol?: number;
  id_categoria?: number;
  activo?: boolean;
  page?: number;
  limit?: number;
}
