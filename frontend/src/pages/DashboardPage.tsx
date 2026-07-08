import { Link } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import StatCard from '../components/StatCard';
import { useUsuariosCount } from '../hooks/useUsuariosCount';
import { useQuery } from '@tanstack/react-query';
import { ticketService } from '../services/ticketService';

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const canSeeUsuarios = user?.role === 'ADMIN' || user?.role === 'SUPERADMIN';
  const usuariosCount = useUsuariosCount(canSeeUsuarios);

  const { data: tickets, isLoading: isLoadingTickets } = useQuery({
    queryKey: ['tickets'],
    queryFn: ticketService.getTickets,
  });

  const ticketsActivos = tickets?.filter(t => !t.estado.es_estado_final).length ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">
            Bienvenido, {user?.nombre} {user?.apellido}
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Métricas del sistema y operaciones activas.
          </p>
        </div>
        <div>
          <Link
            to="/tickets/nuevo"
            className="inline-flex items-center justify-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 transition-colors"
          >
            + Crear Nuevo Ticket
          </Link>
        </div>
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
          value={ticketsActivos}
          icon="ticket"
          loading={isLoadingTickets}
        />
      </div>
    </div>
  );
}
