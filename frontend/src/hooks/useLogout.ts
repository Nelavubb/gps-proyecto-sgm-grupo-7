import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore';
import { authService } from '../services/authService';

/**
 * Cierra la sesión: invalida en el backend, limpia el store y
 * redirige al login. Reutilizable en cualquier página del proyecto.
 */
export function useLogout() {
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const navigate = useNavigate();

  return useMutation({
    mutationFn: () => authService.logout(),
    onSettled: () => {
      clearAuth();
      navigate('/login', { replace: true });
    },
  });
}
