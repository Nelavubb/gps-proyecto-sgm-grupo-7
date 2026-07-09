import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { categoriaService } from '../services/categoriaService';

export function useCategorias() {
  return useQuery({
    queryKey: ['categorias'],
    queryFn: categoriaService.getCategorias,
  });
}

export function useCreateCategoria() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      nombre_categoria: string;
      descripcion?: string;
    }) => categoriaService.createCategoria(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categorias'] });
    },
  });
}

export function useUpdateCategoria() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: { nombre_categoria?: string; descripcion?: string };
    }) => categoriaService.updateCategoria(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categorias'] });
    },
  });
}
