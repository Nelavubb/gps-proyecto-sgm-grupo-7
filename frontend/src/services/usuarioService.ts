import { api } from '../lib/axios';
import type { UsuarioFilters, UsuarioListResponse } from '../types/usuario';

export interface CreateUsuarioPayload {
  nombre: string;
  apellido: string;
  email: string;
  password: string;
  telefono?: string;
  id_rol: number;
  categorias?: string[];
}

export interface UpdateUsuarioPayload {
  nombre?: string;
  apellido?: string;
  email?: string;
  password?: string;
  telefono?: string;
  id_rol?: number;
  categorias?: string[];
}

export const usuarioService = {
  async createUsuario(payload: CreateUsuarioPayload) {
    const { data } = await api.post('/usuarios', payload);
    return data;
  },

  async getUsuarios(filters: UsuarioFilters = {}): Promise<UsuarioListResponse> {
    const params: Record<string, string> = {};

    if (filters.q) params.q = filters.q;
    if (filters.id_rol !== undefined) params.id_rol = String(filters.id_rol);
    if (filters.id_categoria !== undefined) params.id_categoria = String(filters.id_categoria);
    if (filters.activo !== undefined) params.activo = String(filters.activo);
    if (filters.page !== undefined) params.page = String(filters.page);
    if (filters.limit !== undefined) params.limit = String(filters.limit);

    const { data } = await api.get<UsuarioListResponse>('/usuarios', { params });
    return data;
  },

  async updateUsuario(uuid: string, payload: UpdateUsuarioPayload) {
    const { data } = await api.patch(`/usuarios/${uuid}`, payload);
    return data;
  },

  async toggleActivo(uuid: string, activo: boolean) {
    const { data } = await api.patch(`/usuarios/${uuid}/activo`, { activo });
    return data;
  },

  updateMe: async (payload: { nombre?: string; apellido?: string; telefono?: string | null; email?: string }) => {
    const { data } = await api.patch('/usuarios/me', payload);
    return data;
  },

  verifyEmailChange: async (codigo: string) => {
    const { data } = await api.post('/usuarios/me/verify-email', { codigo });
    return data;
  },
};
