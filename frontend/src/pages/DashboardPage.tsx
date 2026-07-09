import { useAuthStore } from '../store/authStore';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import StatCard from '../components/StatCard';
import TicketsEstadoChart from '../components/TicketsEstadoChart';
import TicketsPorFechaChart from '../components/TicketsPorFechaChart';
import ConteoList from '../components/ConteoList';
import { useUsuariosCount } from '../hooks/useUsuariosCount';
import { useTicketsActivosCount } from '../hooks/useTicketsActivosCount';
import { useTicketsPorEstado } from '../hooks/useTicketsPorEstado';
import {
  useTicketsPorCategoria,
  useTicketsPorUbicacion,
} from '../hooks/useTicketsAgrupados';
import { useTicketsPorFecha } from '../hooks/useTicketsPorFecha';
import {
  useSlaCumplimiento,
  useTiempoPromedioResolucion,
} from '../hooks/useSlaMetrics';

// Formatea una duración en milisegundos a un texto corto (min / h / d h).
function formatDuracion(ms: number): string {
  const totalMin = Math.round(ms / 60000);
  if (totalMin < 60) return `${totalMin} min`;
  const horas = totalMin / 60;
  if (horas < 24) return `${horas.toFixed(1)} h`;
  const dias = Math.floor(horas / 24);
  const horasRest = Math.round(horas % 24);
  return `${dias}d ${horasRest}h`;
}

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const canSeeUsuarios = user?.role === 'ADMIN' || user?.role === 'SUPERADMIN';
  const usuariosCount = useUsuariosCount(canSeeUsuarios);
  const ticketsActivos = useTicketsActivosCount();
  const ticketsPorEstado = useTicketsPorEstado();
  const slaCumplimiento = useSlaCumplimiento();
  const mttr = useTiempoPromedioResolucion();
  const ticketsPorCategoria = useTicketsPorCategoria();
  const ticketsPorUbicacion = useTicketsPorUbicacion();
  const ticketsPorFecha = useTicketsPorFecha();

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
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
            state={{ from: '/dashboard' }}
            className="flex items-center gap-2 rounded bg-emerald-700 px-5 py-3 text-sm font-semibold uppercase tracking-wider text-white transition-colors hover:bg-emerald-800"
          >
            <Icon name="ticket" className="h-4 w-4" />
            Crear Nuevo Ticket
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
          value={ticketsActivos.data ?? 0}
          icon="ticket"
          loading={ticketsActivos.isLoading}
          error={ticketsActivos.isError}
        />

        <StatCard
          label="Cumplimiento de SLA"
          value={slaCumplimiento.data != null ? `${slaCumplimiento.data}%` : '—'}
          icon="check"
          hint="finalizados cerrados en plazo"
          loading={slaCumplimiento.isLoading}
          error={slaCumplimiento.isError}
        />

        <StatCard
          label="Tiempo prom. de resolución"
          value={mttr.data != null ? formatDuracion(mttr.data) : '—'}
          icon="clock"
          hint="promedio creación → cierre"
          loading={mttr.isLoading}
          error={mttr.isError}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <TicketsEstadoChart
          data={ticketsPorEstado.data ?? []}
          loading={ticketsPorEstado.isLoading}
          error={ticketsPorEstado.isError}
        />
        <TicketsPorFechaChart
          data={ticketsPorFecha.data ?? []}
          loading={ticketsPorFecha.isLoading}
          error={ticketsPorFecha.isError}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ConteoList
          title="Tickets por categoría"
          data={ticketsPorCategoria.data ?? []}
          loading={ticketsPorCategoria.isLoading}
          error={ticketsPorCategoria.isError}
        />
        <ConteoList
          title="Tickets por ubicación"
          data={ticketsPorUbicacion.data ?? []}
          loading={ticketsPorUbicacion.isLoading}
          error={ticketsPorUbicacion.isError}
        />
      </div>
    </div>
  );
}
