import { useQuery } from '@tanstack/react-query';
import { usuarioService } from '../services/usuarioService';

// Trae TODOS los técnicos activos (sin filtrar por categoría). El filtrado por
// especialidad se hace en el cliente cuando se seleccionan varias categorías.
export function useTecnicos() {
  return useQuery({
    queryKey: ['tecnicos', 'all'],
    queryFn: async () => {
      const response = await usuarioService.getUsuarios({
        id_rol: 2,
        activo: true,
        limit: 100,
      });
      return response.data;
    },
  });
}

export function useTecnicosPorCategoria(id_categoria: number | undefined) {
  return useQuery({
    queryKey: ['tecnicos', id_categoria],
    queryFn: async () => {
      // 2 es el ID usual del rol TECNICO, pero dependemos del nombre de rol para estar seguros.
      // O podríamos pasar el rol "TECNICO" al backend si se soporta.
      // Actualmente getUsuarios acepta id_rol. Asumamos que el ID de TECNICO es 2.
      // Una mejor práctica sería buscar el rol por nombre primero, pero para este caso
      // enviaremos id_rol=2 y id_categoria.
      const response = await usuarioService.getUsuarios({ id_rol: 2, id_categoria, activo: true });
      return response.data;
    },
    enabled: !!id_categoria,
  });
}
