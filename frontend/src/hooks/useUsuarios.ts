import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { usuarioService, type CreateUsuarioPayload, type UpdateUsuarioPayload } from '../services/usuarioService';
import type { UsuarioFilters } from '../types/usuario';

export function useUsuarios(filters: UsuarioFilters = {}) {
  return useQuery({
    queryKey: ['usuarios', filters],
    queryFn: () => usuarioService.getUsuarios(filters),
  });
}

export function useCreateUsuario() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateUsuarioPayload) =>
      usuarioService.createUsuario(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usuarios'] });
    },
  });
}

export function useUpdateUsuario() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ uuid, payload }: { uuid: string; payload: UpdateUsuarioPayload }) =>
      usuarioService.updateUsuario(uuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usuarios'] });
    },
  });
}

export function useToggleActivo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ uuid, activo }: { uuid: string; activo: boolean }) =>
      usuarioService.toggleActivo(uuid, activo),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usuarios'] });
    },
  });
}

export function useUpdateMe() {
  return useMutation({
    mutationFn: (payload: { nombre?: string; apellido?: string; telefono?: string | null; email?: string }) =>
      usuarioService.updateMe(payload),
  });
}

export function useVerifyEmailChange() {
  return useMutation({
    mutationFn: (codigo: string) => usuarioService.verifyEmailChange(codigo),
  });
}
