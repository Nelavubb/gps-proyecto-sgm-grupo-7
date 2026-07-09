import { api } from '../lib/axios';

export interface Ubicacion {
  id_ubicacion: number;
  nombre: string;
  activo: boolean;
  fecha_creacion: string;
}

export const ubicacionService = {
  async getUbicaciones(): Promise<Ubicacion[]> {
    const { data } = await api.get<Ubicacion[]>('/ubicaciones');
    return data;
  },

  async createUbicacion(nombre: string): Promise<Ubicacion> {
    const { data } = await api.post('/ubicaciones', { nombre });
    return data;
  },

  async updateUbicacion(
    id: number,
    nombre: string,
  ): Promise<Ubicacion> {
    const { data } = await api.patch(`/ubicaciones/${id}`, { nombre });
    return data;
  },
};
