import { useAuthStore } from '../store/authStore';
import StatCard from '../components/StatCard';
import TicketsEstadoChart from '../components/TicketsEstadoChart';
import { useUsuariosCount } from '../hooks/useUsuariosCount';
import { useTicketsActivosCount } from '../hooks/useTicketsActivosCount';
import { useTicketsPorEstado } from '../hooks/useTicketsPorEstado';

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const canSeeUsuarios = user?.role === 'ADMIN' || user?.role === 'SUPERADMIN';
  const usuariosCount = useUsuariosCount(canSeeUsuarios);
  const ticketsActivos = useTicketsActivosCount();
  const ticketsPorEstado = useTicketsPorEstado();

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
          value={ticketsActivos.data ?? 0}
          icon="ticket"
          loading={ticketsActivos.isLoading}
          error={ticketsActivos.isError}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <TicketsEstadoChart
          data={ticketsPorEstado.data ?? []}
          loading={ticketsPorEstado.isLoading}
          error={ticketsPorEstado.isError}
        />
      </div>
    </div>
  );
}
