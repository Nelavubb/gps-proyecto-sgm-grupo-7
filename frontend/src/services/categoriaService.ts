import { api } from '../lib/axios';

export interface Categoria {
  id_categoria: number;
  nombre_categoria: string;
  descripcion: string | null;
  activo: boolean;
  fecha_creacion: string;
}

export const categoriaService = {
  async getCategorias(): Promise<Categoria[]> {
    const { data } = await api.get<Categoria[]>('/categorias');
    return data;
  },

  async createCategoria(payload: {
    nombre_categoria: string;
    descripcion?: string;
  }): Promise<Categoria> {
    const { data } = await api.post('/categorias', payload);
    return data;
  },

  async updateCategoria(
    id: number,
    payload: { nombre_categoria?: string; descripcion?: string },
  ): Promise<Categoria> {
    const { data } = await api.patch(`/categorias/${id}`, payload);
    return data;
  },
};
