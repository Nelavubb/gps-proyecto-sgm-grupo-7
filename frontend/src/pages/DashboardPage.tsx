import { useAuthStore } from '../store/authStore';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import StatCard from '../components/StatCard';
import TicketsEstadoChart from '../components/TicketsEstadoChart';
import TicketsPorFechaChart from '../components/TicketsPorFechaChart';
import ConteoList from '../components/ConteoList';
import { useUsuariosCount } from '../hooks/useUsuariosCount';
import {
  useTicketsActivosCount,
  useTicketsFinalizadosCount,
} from '../hooks/useTicketsActivosCount';
import { useTicketsPorEstado } from '../hooks/useTicketsPorEstado';
import {
  useTicketsPorCategoria,
  useTicketsPorUbicacion,
} from '../hooks/useTicketsAgrupados';
import { useTicketsPorFecha } from '../hooks/useTicketsPorFecha';
import {
  useSlaCumplimiento,
  useTiempoPromedioResolucion,
  useTicketsPorVencer,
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
  const ticketsFinalizados = useTicketsFinalizadosCount();
  const ticketsPorEstado = useTicketsPorEstado();
  const slaCumplimiento = useSlaCumplimiento();
  const mttr = useTiempoPromedioResolucion();
  const ticketsPorVencer = useTicketsPorVencer();
  const ticketsPorCategoria = useTicketsPorCategoria();
  const ticketsPorUbicacion = useTicketsPorUbicacion();
  const ticketsPorFecha = useTicketsPorFecha();

  // Personalización del dashboard según el rol.
  const isTecnico = user?.role === 'TECNICO';
  const isUsuario = !canSeeUsuarios && !isTecnico;
  const showKpis = canSeeUsuarios || isTecnico; // SLA + MTTR (roles operativos)
  const showCategoria = canSeeUsuarios; // distribución por categoría: solo admin
  const showUbicacion = canSeeUsuarios || isTecnico; // ubicación: admin + técnico
  const activosLabel = isUsuario
    ? 'Mis tickets activos'
    : isTecnico
      ? 'Tickets asignados activos'
      : 'Tickets activos';
  const subtitulo = isUsuario
    ? 'Resumen de tus reportes.'
    : isTecnico
      ? 'Resumen de tus tickets asignados.'
      : 'Métricas del sistema y operaciones activas.';
  // El usuario tiene 2 tarjetas → 2 columnas para ocupar todo el ancho.
  const cardsGridCols = isUsuario
    ? 'sm:grid-cols-2'
    : 'sm:grid-cols-2 lg:grid-cols-4';

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">
            Bienvenido, {user?.nombre} {user?.apellido}
          </h1>
          <p className="mt-1 text-sm text-stone-500">{subtitulo}</p>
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

      <div className={`grid grid-cols-1 gap-4 ${cardsGridCols}`}>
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
          label={activosLabel}
          value={ticketsActivos.data ?? 0}
          icon="ticket"
          loading={ticketsActivos.isLoading}
          error={ticketsActivos.isError}
        />

        {isUsuario && (
          <StatCard
            label="Mis tickets finalizados"
            value={ticketsFinalizados.data ?? 0}
            icon="check"
            loading={ticketsFinalizados.isLoading}
            error={ticketsFinalizados.isError}
          />
        )}

        {showKpis && (
          <>
            <StatCard
              label="Cumplimiento de SLA"
              value={
                slaCumplimiento.data != null ? `${slaCumplimiento.data}%` : '—'
              }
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
          </>
        )}

        {isTecnico && (
          <StatCard
            label="Tickets por vencer"
            value={ticketsPorVencer.data ?? 0}
            icon="alert-triangle"
            hint="SLA vence pronto o vencido"
            loading={ticketsPorVencer.isLoading}
            error={ticketsPorVencer.isError}
          />
        )}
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

      {(showCategoria || showUbicacion) && (
        <div
          className={`grid grid-cols-1 gap-4 ${
            showCategoria && showUbicacion ? 'lg:grid-cols-2' : ''
          }`}
        >
          {showCategoria && (
            <ConteoList
              title="Tickets por categoría"
              data={ticketsPorCategoria.data ?? []}
              loading={ticketsPorCategoria.isLoading}
              error={ticketsPorCategoria.isError}
            />
          )}
          {showUbicacion && (
            <ConteoList
              title="Tickets por ubicación"
              data={ticketsPorUbicacion.data ?? []}
              loading={ticketsPorUbicacion.isLoading}
              error={ticketsPorUbicacion.isError}
            />
          )}
        </div>
      )}
    </div>
  );
}
