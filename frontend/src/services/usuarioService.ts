import { api } from '../lib/axios';
import type { UsuarioFilters, UsuarioListResponse } from '../types/usuario';

export const usuarioService = {
  async getUsuarios(filters: UsuarioFilters = {}): Promise<UsuarioListResponse> {
    const params: Record<string, string> = {};

    if (filters.q) params.q = filters.q;
    if (filters.id_rol !== undefined) params.id_rol = String(filters.id_rol);
    if (filters.activo !== undefined) params.activo = String(filters.activo);
    if (filters.page !== undefined) params.page = String(filters.page);
    if (filters.limit !== undefined) params.limit = String(filters.limit);

    const { data } = await api.get<UsuarioListResponse>('/usuarios', { params });
    return data;
  },
};
