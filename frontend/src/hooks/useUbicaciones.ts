import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ubicacionService } from '../services/ubicacionService';

export function useUbicaciones() {
  return useQuery({
    queryKey: ['ubicaciones'],
    queryFn: ubicacionService.getUbicaciones,
  });
}

export function useCreateUbicacion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (nombre: string) =>
      ubicacionService.createUbicacion(nombre),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ubicaciones'] });
    },
  });
}

export function useUpdateUbicacion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, nombre }: { id: number; nombre: string }) =>
      ubicacionService.updateUbicacion(id, nombre),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ubicaciones'] });
    },
  });
}
