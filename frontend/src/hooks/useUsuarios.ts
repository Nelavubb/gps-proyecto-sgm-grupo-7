import { useQuery } from '@tanstack/react-query';
import { usuarioService } from '../services/usuarioService';
import type { UsuarioFilters } from '../types/usuario';

export function useUsuarios(filters: UsuarioFilters = {}) {
  return useQuery({
    queryKey: ['usuarios', filters],
    queryFn: () => usuarioService.getUsuarios(filters),
  });
}
