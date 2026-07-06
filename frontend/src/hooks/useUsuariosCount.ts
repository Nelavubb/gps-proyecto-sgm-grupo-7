import { useQuery } from '@tanstack/react-query';
import { usuariosService } from '../services/usuariosService';

/**
 * Devuelve el total de usuarios registrados. Solo ADMIN/SUPERADMIN pueden
 * consultar el endpoint, por eso se puede deshabilitar con `enabled`.
 */
export function useUsuariosCount(enabled = true) {
  return useQuery({
    queryKey: ['usuarios', 'count'],
    queryFn: () => usuariosService.findAll({ page: 1, limit: 1 }),
    select: (res) => res.total,
    enabled,
  });
}
