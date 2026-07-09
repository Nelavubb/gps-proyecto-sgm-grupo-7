import { useState, useMemo, useEffect } from 'react';
import { useTickets } from '../hooks/useTickets';
import Icon from '../components/Icon';
import StatCard from '../components/StatCard';
import { Link } from 'react-router-dom';
import { getEstadoStyle } from '../lib/estadoStyle';
import type { Ticket } from '../types/ticket';

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-CL', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface ComentarioResolucion {
  comentario: string;
  tecnicoName: string;
  fecha: string;
  estadoDestino: string;
}

export default function ReportsPage() {
  const { data: tickets, isLoading, isError } = useTickets();

  /* --- Filtros --- */
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategoria, setSelectedCategoria] = useState('');
  const [selectedEstado, setSelectedEstado] = useState('');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');

  /* Debounce para la búsqueda */
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput), 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  /* 
   * Función para extraer el comentario/explicación que envió el técnico.
   * Busca en el historial el cambio de estado (ej: a 'Por_Validar' o 'Finalizado') que contenga una nota.
   * Si no, recurre a la validación de cierre como fallback.
   */
  const getComentarioTecnico = (ticket: Ticket): ComentarioResolucion | null => {
    // 1. Buscar en el historial algún cambio de estado con nota explicativa
    const cambioEstadoConNota = ticket.historial?.find(
      (h) =>
        h.accion === 'CAMBIO_ESTADO' &&
        h.valor_nuevo &&
        h.valor_nuevo.includes('- Nota:')
    );

    if (cambioEstadoConNota && cambioEstadoConNota.valor_nuevo) {
      const parts = cambioEstadoConNota.valor_nuevo.split('- Nota: ');
      const comentario = parts[1];
      const tecnicoName = `${cambioEstadoConNota.usuario_accion.nombre} ${cambioEstadoConNota.usuario_accion.apellido}`;
      return {
        comentario,
        tecnicoName,
        fecha: cambioEstadoConNota.fecha_cambio,
        estadoDestino: parts[0].trim().replace(/_/g, ' '),
      };
    }

    // 2. Fallback a validación de cierre
    if (ticket.validacion_cierre && ticket.validacion_cierre.comentario_cierre) {
      const val = ticket.validacion_cierre;
      const tecnicoName = val.usuario_validador
        ? `${val.usuario_validador.nombre} ${val.usuario_validador.apellido}`
        : 'Técnico';
      return {
        comentario: val.comentario_cierre || '',
        tecnicoName,
        fecha: val.fecha_validacion,
        estadoDestino: 'Finalizado',
      };
    }

    return null;
  };

  /* Filtrar solo los tickets que tengan comentarios de técnicos */
  const ticketsConResolucion = useMemo(() => {
    if (!tickets) return [];
    return tickets
      .map((t) => ({ ticket: t, resolucion: getComentarioTecnico(t) }))
      .filter((item) => item.resolucion !== null) as { ticket: Ticket; resolucion: ComentarioResolucion }[];
  }, [tickets]);

  /* Obtener lista de categorías únicas para el filtro */
  const categoriasDisponibles = useMemo(() => {
    const set = new Set<string>();
    ticketsConResolucion.forEach(({ ticket }) =>
      ticket.categorias_ticket.forEach((ct) =>
        set.add(ct.categoria.nombre_categoria)
      )
    );
    return Array.from(set).sort();
  }, [ticketsConResolucion]);

  /* Filtrar la lista final */
  const filteredTickets = useMemo(() => {
    const query = debouncedSearch.toLowerCase().trim();
    const desde = fechaDesde ? new Date(`${fechaDesde}T00:00:00`) : null;
    const hasta = fechaHasta ? new Date(`${fechaHasta}T23:59:59.999`) : null;

    return ticketsConResolucion.filter(({ ticket, resolucion }) => {
      // 1. Filtrado por texto (Título o nombre del técnico)
      const tecnicoMatch = resolucion.tecnicoName.toLowerCase().includes(query);
      const tituloMatch = ticket.titulo.toLowerCase().includes(query);

      if (query && !tituloMatch && !tecnicoMatch) return false;

      // 2. Filtrado por categoría
      if (
        selectedCategoria &&
        !ticket.categorias_ticket.some(
          (ct) => ct.categoria.nombre_categoria === selectedCategoria
        )
      ) {
        return false;
      }

      // 3. Filtrado por estado del ticket
      if (selectedEstado && ticket.estado.nombre_estado !== selectedEstado) {
        return false;
      }

      // 4. Filtrado por fechas
      const fechaRes = new Date(resolucion.fecha);
      if (desde && fechaRes < desde) return false;
      if (hasta && fechaRes > hasta) return false;

      return true;
    });
  }, [ticketsConResolucion, debouncedSearch, selectedCategoria, selectedEstado, fechaDesde, fechaHasta]);

  const hasActiveFilters =
    !!debouncedSearch || !!selectedCategoria || !!selectedEstado || !!fechaDesde || !!fechaHasta;

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setSelectedCategoria('');
    setSelectedEstado('');
    setFechaDesde('');
    setFechaHasta('');
  };

  /* --- Métricas --- */
  const stats = useMemo(() => {
    if (!tickets) return { totalPorValidar: 0, totalFinalizados: 0, totalComentarios: 0 };
    return {
      totalPorValidar: tickets.filter((t) => t.estado.nombre_estado === 'Por_Validar').length,
      totalFinalizados: tickets.filter((t) => t.estado.nombre_estado === 'Finalizado').length,
      totalComentarios: ticketsConResolucion.length,
    };
  }, [tickets, ticketsConResolucion]);

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-5 text-red-800">
        Error al cargar los reportes de tickets. Por favor intente más tarde.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-700 text-white">
              <Icon name="chart" className="h-5 w-5" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-stone-900">
              Evaluación y Reporte de Resoluciones
            </h1>
          </div>
          <p className="mt-1 pl-[52px] text-sm text-stone-500">
            Revise los mensajes y explicaciones que los técnicos envían al solicitar validación de cierre.
          </p>
        </div>
      </div>

      {/* Tarjetas de Métricas */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Pendientes de Evaluación (Por Validar)"
          value={stats.totalPorValidar}
          icon="clock"
          hint="Requieren revisión urgente del administrador"
        />
        <StatCard
          label="Cierres Evaluados (Finalizados)"
          value={stats.totalFinalizados}
          icon="check"
          hint="Incidentes cerrados definitivamente"
        />
        <StatCard
          label="Tickets con Notas de Técnicos"
          value={stats.totalComentarios}
          icon="users"
          hint="Explicaciones totales del equipo técnico"
        />
      </div>

      {/* ── Filters ─────────────────────────────────────────── */}
      <div className="mb-6 rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
          <Icon name="filter" className="h-4 w-4" />
          Filtros
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {/* Search */}
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400">
              <Icon name="search" className="h-4 w-4" />
            </span>
            <input
              type="text"
              placeholder="Buscar por título o técnico..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full rounded-md border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>

          {/* Category select */}
          <select
            value={selectedCategoria}
            onChange={(e) => setSelectedCategoria(e.target.value)}
            className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          >
            <option value="">Todas las categorías</option>
            {categoriasDisponibles.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          {/* Status select */}
          <select
            value={selectedEstado}
            onChange={(e) => setSelectedEstado(e.target.value)}
            className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          >
            <option value="">Todos los estados</option>
            <option value="Por_Validar">Pendiente de Aprobación</option>
            <option value="Finalizado">Evaluado (Finalizado)</option>
          </select>

          {/* Date from */}
          <div className="relative flex items-center">
            <span className="absolute left-3 text-xs font-semibold uppercase text-stone-400">
              Desde
            </span>
            <input
              type="date"
              value={fechaDesde}
              onChange={(e) => setFechaDesde(e.target.value)}
              className="w-full rounded-md border border-stone-300 bg-white py-2 pl-14 pr-3 text-sm text-stone-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>

          {/* Date to */}
          <div className="relative flex items-center">
            <span className="absolute left-3 text-xs font-semibold uppercase text-stone-400">
              Hasta
            </span>
            <input
              type="date"
              value={fechaHasta}
              onChange={(e) => setFechaHasta(e.target.value)}
              className="w-full rounded-md border border-stone-300 bg-white py-2 pl-14 pr-3 text-sm text-stone-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>
        </div>

        {/* Clear filters */}
        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleClearFilters}
            className="mt-3 flex items-center gap-1 text-xs font-semibold text-emerald-700 transition-colors hover:text-emerald-900"
          >
            <Icon name="x" className="h-3.5 w-3.5" />
            Limpiar filtros
          </button>
        )}
      </div>

      {/* Grid de Reportes / Comentarios */}
      {filteredTickets.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-stone-300 bg-white p-12 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-stone-100 text-stone-400">
            <Icon name="ticket" className="h-6 w-6" />
          </span>
          <h3 className="mt-4 text-lg font-semibold text-stone-900">
            No se encontraron mensajes de técnicos
          </h3>
          <p className="mt-2 text-sm text-stone-500 max-w-sm">
            {hasActiveFilters
              ? 'Prueba modificando tus filtros o ingresando una búsqueda diferente.'
              : 'Aún no se han registrado mensajes de resolución por técnicos en esta rama.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {filteredTickets.map(({ ticket, resolucion }) => {
            const isPorValidar = ticket.estado.nombre_estado === 'Por_Validar';
            const badgeStyle = getEstadoStyle(ticket.estado.nombre_estado);

            return (
              <div
                key={ticket.uuid_ticket}
                className={`group relative flex flex-col justify-between rounded-lg border p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${
                  isPorValidar
                    ? 'border-amber-200 bg-amber-50/20'
                    : 'border-stone-200 bg-white'
                }`}
              >
                <div>
                  {/* Fila superior: Estado, Alerta de evaluación y Fecha */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider ${badgeStyle}`}
                      >
                        {ticket.estado.nombre_estado.replace(/_/g, ' ')}
                      </span>
                      {isPorValidar && (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 animate-pulse">
                          <Icon name="alert-triangle" className="h-3 w-3" />
                          Requiere Evaluación
                        </span>
                      )}
                    </div>
                    {resolucion.fecha && (
                      <span className="flex items-center gap-1 text-xs text-stone-400">
                        <Icon name="clock" className="h-3.5 w-3.5" />
                        {formatDate(resolucion.fecha)}
                      </span>
                    )}
                  </div>

                  {/* Título de Ticket */}
                  <h3 className="mt-3 text-lg font-bold text-stone-900 group-hover:text-emerald-800 transition-colors line-clamp-1">
                    {ticket.titulo}
                  </h3>

                  {/* Categorías */}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {ticket.categorias_ticket.map((ct) => (
                      <span
                        key={ct.id_categorias_ticket}
                        className="rounded bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-600 border border-stone-200"
                      >
                        {ct.categoria.nombre_categoria}
                      </span>
                    ))}
                  </div>

                  {/* Mensaje Explicativo del Técnico */}
                  <div
                    className={`mt-4 rounded-md border-l-4 p-3.5 ${
                      isPorValidar
                        ? 'border-amber-500 bg-amber-50/50'
                        : 'border-emerald-500 bg-emerald-50/30'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[9px] uppercase tracking-wider text-stone-400">
                        Explicación de Trabajo ({resolucion.tecnicoName})
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-stone-700 italic">
                      "{resolucion.comentario || 'El técnico no adjuntó una explicación en el último envío.'}"
                    </p>
                  </div>
                </div>

                {/* Acción: Botón para ir al Ticket */}
                <div className="mt-5 border-t border-stone-100 pt-4 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                      <Icon name="user" className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-xs font-medium text-stone-500">
                      Técnico: <span className="font-bold text-stone-700">{resolucion.tecnicoName}</span>
                    </span>
                  </div>
                  <Link
                    to={`/tickets/${ticket.uuid_ticket}`}
                    className={`inline-flex items-center gap-1 rounded border px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                      isPorValidar
                        ? 'bg-amber-600 hover:bg-amber-700 border-amber-600 text-white shadow-sm'
                        : 'bg-stone-50 hover:bg-emerald-50 border-stone-200 hover:border-emerald-200 text-stone-700 hover:text-emerald-700'
                    }`}
                  >
                    <Icon name={isPorValidar ? 'edit' : 'eye'} className="h-3.5 w-3.5" />
                    {isPorValidar ? 'Evaluar Cierre' : 'Ver detalle'}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
