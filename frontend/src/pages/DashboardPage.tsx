import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore';
import { authService } from '../services/authService';

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const navigate = useNavigate();

  const logoutMutation = useMutation({
    mutationFn: () => authService.logout(),
    onSettled: () => {
      clearAuth();
      navigate('/login', { replace: true });
    },
  });

  return (
    <div className="min-h-screen bg-stone-100 p-8">
      <div className="mx-auto max-w-2xl rounded-md border border-stone-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-stone-900">
          Bienvenido, {user?.nombre} {user?.apellido}
        </h1>
        <p className="mt-2 text-sm text-stone-500">
          Esta es la pantalla temporal post-login. Las vistas por rol se
          implementarán en próximas iteraciones.
        </p>
        <button
          onClick={() => logoutMutation.mutate()}
          disabled={logoutMutation.isPending}
          className="mt-6 rounded bg-emerald-700 px-4 py-2 text-sm font-semibold uppercase tracking-wider text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {logoutMutation.isPending ? 'Cerrando...' : 'Cerrar sesión'}
        </button>
      </div>
    </div>
  );
}
