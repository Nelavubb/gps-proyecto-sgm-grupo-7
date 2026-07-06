import { api } from '../lib/axios';
import type { PaginatedUsuarios } from '../types/usuario';

export interface UsuariosQuery {
  activo?: boolean;
  id_rol?: number;
  q?: string;
  page?: number;
  limit?: number;
}

export const usuariosService = {
  async findAll(query: UsuariosQuery = {}): Promise<PaginatedUsuarios> {
    const { data } = await api.get<PaginatedUsuarios>('/usuarios', {
      params: query,
    });
    return data;
  },
};
