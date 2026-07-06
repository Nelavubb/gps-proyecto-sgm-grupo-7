import { useAuthStore } from '../store/authStore';
import StatCard from '../components/StatCard';
import { useUsuariosCount } from '../hooks/useUsuariosCount';

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const canSeeUsuarios = user?.role === 'ADMIN' || user?.role === 'SUPERADMIN';
  const usuariosCount = useUsuariosCount(canSeeUsuarios);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">
          Bienvenido, {user?.nombre} {user?.apellido}
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Métricas del sistema y operaciones activas.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {canSeeUsuarios && (
          <StatCard
            label="Usuarios registrados"
            value={usuariosCount.data ?? 0}
            icon="users"
            loading={usuariosCount.isLoading}
            error={usuariosCount.isError}
          />
        )}

        <StatCard
          label="Tickets activos"
          value="—"
          icon="ticket"
          disabled
          hint="Disponible al integrar la API de tickets"
        />
      </div>
    </div>
  );
}
