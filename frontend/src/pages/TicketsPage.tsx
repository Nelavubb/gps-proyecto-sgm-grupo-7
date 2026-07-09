import { useState, useMemo, useEffect } from 'react';
import { useTickets } from '../hooks/useTickets';
import Icon from '../components/Icon';
import type { Ticket } from '../types/ticket';
import { Link } from 'react-router-dom';
import { getTimeRemaining } from '../utils/dateFormatter';

/* ─── Mapas de estilos ────────────────────────────────────── */
const ESTADO_STYLE: Record<
  string,
  { label: string; badge: string; dot: string }
> = {
  PENDIENTE: {
    label: 'Pendiente',
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
  },
  ASIGNADO: {
    label: 'Asignado',
    badge: 'bg-blue-100 text-blue-800 border-blue-200',
    dot: 'bg-blue-500',
  },
  ENPROCESO: {
    label: 'En Proceso',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    dot: 'bg-emerald-500',
  },
  POR_VALIDAR: {
    label: 'Por Validar',
    badge: 'bg-purple-100 text-purple-800 border-purple-200',
    dot: 'bg-purple-500',
  },
  FINALIZADO: {
    label: 'Finalizado',
    badge: 'bg-stone-100 text-stone-600 border-stone-200',
    dot: 'bg-stone-400',
  },
};

const PRIORIDAD_BADGE: Record<string, string> = {
  BAJA: 'bg-stone-100 text-stone-700 border-stone-200',
  MEDIA: 'bg-blue-100 text-blue-800 border-blue-200',
  ALTA: 'bg-amber-100 text-amber-800 border-amber-200',
  CRITICA: 'bg-red-100 text-red-800 border-red-200',
};

const FALLBACK_BADGE = 'bg-stone-100 text-stone-700 border-stone-200';

/* Cantidad de cards por página */
const PAGE_SIZE = 15;

/* Opciones de estado (el value coincide con nombre_estado de la BD) */
const ESTADO_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'Todos los estados' },
  { value: 'Pendiente', label: 'Pendiente' },
  { value: 'Asignado', label: 'Asignado' },
  { value: 'EnProceso', label: 'En Proceso' },
  { value: 'Por_Validar', label: 'Por Validar' },
  { value: 'Finalizado', label: 'Finalizado' },
];

/* ─── Helpers ─────────────────────────────────────────────── */
function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-CL', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/* ─── Skeleton card ───────────────────────────────────────── */
function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex justify-between">
        <div className="h-5 w-20 rounded-full bg-stone-200" />
        <div className="h-5 w-16 rounded-full bg-stone-200" />
      </div>
      <div className="h-4 w-3/4 rounded bg-stone-200" />
      <div className="mt-2 h-3 w-full rounded bg-stone-100" />
      <div className="mt-1.5 h-3 w-5/6 rounded bg-stone-100" />
      <div className="mt-4 flex justify-between border-t border-stone-100 pt-3">
        <div className="h-3 w-24 rounded bg-stone-200" />
        <div className="h-3 w-16 rounded bg-stone-100" />
      </div>
    </div>
  );
}

/* ─── Main Page ───────────────────────────────────────────── */
export default function TicketsPage() {
  const { data: tickets, isLoading, isError } = useTickets();

  /* --- Filter state --- */
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedEstado, setSelectedEstado] = useState('');
  const [selectedCategoria, setSelectedCategoria] = useState('');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [page, setPage] = useState(1);

  /* Debounce del buscador */
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput), 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  /* Al cambiar cualquier filtro, volver a la primera página */
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage(1);
  }, [debouncedSearch, selectedEstado, selectedCategoria, fechaDesde, fechaHasta]);

  /* Categorías disponibles, extraídas de los tickets cargados */
  const allCategorias = useMemo(() => {
    if (!tickets) return [];
    const set = new Set<string>();
    tickets.forEach((t) =>
      t.categorias_ticket.forEach((ct) =>
        set.add(ct.categoria.nombre_categoria),
      ),
    );
    return Array.from(set).sort();
  }, [tickets]);

  /* Filtrado (todo del lado del cliente) */
  const filtered = useMemo(() => {
    if (!tickets) return [];
    const q = debouncedSearch.trim().toLowerCase();
    const desde = fechaDesde ? new Date(`${fechaDesde}T00:00:00`) : null;
    const hasta = fechaHasta ? new Date(`${fechaHasta}T23:59:59.999`) : null;

    return tickets.filter((t) => {
      if (q && !t.titulo.toLowerCase().includes(q)) return false;
      if (selectedEstado && t.estado.nombre_estado !== selectedEstado)
        return false;
      if (
        selectedCategoria &&
        !t.categorias_ticket.some(
          (ct) => ct.categoria.nombre_categoria === selectedCategoria,
        )
      )
        return false;
      const creada = new Date(t.fecha_creacion);
      if (desde && creada < desde) return false;
      if (hasta && creada > hasta) return false;
      return true;
    });
  }, [
    tickets,
    debouncedSearch,
    selectedEstado,
    selectedCategoria,
    fechaDesde,
    fechaHasta,
  ]);

  const hasActiveFilters =
    !!debouncedSearch ||
    !!selectedEstado ||
    !!selectedCategoria ||
    !!fechaDesde ||
    !!fechaHasta;

  /* Paginación (sobre los resultados ya filtrados) */
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = useMemo(
    () => filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [filtered, currentPage],
  );
  const rangeStart = filtered.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(currentPage * PAGE_SIZE, filtered.length);

  function clearFilters() {
    setSearchInput('');
    setDebouncedSearch('');
    setSelectedEstado('');
    setSelectedCategoria('');
    setFechaDesde('');
    setFechaHasta('');
    setPage(1);
  }

  /* ─────────────────────────────────────────────────────────── */
  return (
    <div className="min-h-screen bg-stone-100">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* ── Header ──────────────────────────────────────────── */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-700 text-white">
                <Icon name="ticket" className="h-5 w-5" />
              </span>
              <h1 className="text-2xl font-bold tracking-tight text-stone-900">
                Tickets
              </h1>
            </div>
            <p className="mt-1 pl-[52px] text-sm text-stone-500">
              {tickets
                ? hasActiveFilters
                  ? `${filtered.length} de ${tickets.length} ticket${tickets.length !== 1 ? 's' : ''}`
                  : `${tickets.length} ticket${tickets.length !== 1 ? 's' : ''} registrado${tickets.length !== 1 ? 's' : ''}`
                : 'Cargando...'}
            </p>
          </div>
          <div>
            <Link
              to="/tickets/nuevo"
              state={{ from: '/tickets' }}
              className="inline-flex items-center justify-center rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 transition-colors"
            >
              + Crear Nuevo Ticket
            </Link>
          </div>
        </div>

        {/* ── Filtros ─────────────────────────────────────────── */}
        <div className="mb-6 rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
            <Icon name="filter" className="h-4 w-4" />
            Filtros
          </div>

          {/* Búsqueda por nombre */}
          <div className="relative mb-3">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400">
              <Icon name="search" className="h-4 w-4" />
            </span>
            <input
              id="filter-search"
              type="text"
              placeholder="Buscar por nombre del ticket..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full rounded-md border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>

          {/* Selects + fechas */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {/* Estado */}
            <div>
              <label
                htmlFor="filter-estado"
                className="mb-1 block text-xs font-medium text-stone-500"
              >
                Estado
              </label>
              <select
                id="filter-estado"
                value={selectedEstado}
                onChange={(e) => setSelectedEstado(e.target.value)}
                className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              >
                {ESTADO_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Categoría (tipo de falla) */}
            <div>
              <label
                htmlFor="filter-categoria"
                className="mb-1 block text-xs font-medium text-stone-500"
              >
                Categoría
              </label>
              <select
                id="filter-categoria"
                value={selectedCategoria}
                onChange={(e) => setSelectedCategoria(e.target.value)}
                className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              >
                <option value="">Todas las categorías</option>
                {allCategorias.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Fecha desde */}
            <div>
              <label
                htmlFor="filter-desde"
                className="mb-1 block text-xs font-medium text-stone-500"
              >
                Desde
              </label>
              <input
                id="filter-desde"
                type="date"
                value={fechaDesde}
                max={fechaHasta || undefined}
                onChange={(e) => setFechaDesde(e.target.value)}
                className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>

            {/* Fecha hasta */}
            <div>
              <label
                htmlFor="filter-hasta"
                className="mb-1 block text-xs font-medium text-stone-500"
              >
                Hasta
              </label>
              <input
                id="filter-hasta"
                type="date"
                value={fechaHasta}
                min={fechaDesde || undefined}
                onChange={(e) => setFechaHasta(e.target.value)}
                className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
          </div>

          {/* Limpiar filtros */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-3 flex items-center gap-1 text-xs font-semibold text-emerald-700 transition-colors hover:text-emerald-900"
            >
              <Icon name="x" className="h-3.5 w-3.5" />
              Limpiar filtros
            </button>
          )}
        </div>

        {/* ── Loading ─────────────────────────────────────────── */}
        {isLoading && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        )}

        {/* ── Error ───────────────────────────────────────────── */}
        {!isLoading && isError && (
          <div className="rounded-lg border border-stone-200 bg-white px-5 py-12 text-center text-sm text-red-500 shadow-sm">
            Ocurrió un error al cargar los tickets. Intenta de nuevo.
          </div>
        )}

        {/* ── Vacío ───────────────────────────────────────────── */}
        {!isLoading && !isError && tickets && filtered.length === 0 && (
          <div className="rounded-lg border border-stone-200 bg-white px-5 py-16 text-center shadow-sm">
            <div className="flex flex-col items-center gap-2 text-stone-400">
              <Icon name="ticket" className="h-10 w-10 text-stone-300" />
              <span className="text-sm">
                {tickets.length === 0
                  ? 'Aún no hay tickets registrados.'
                  : 'No se encontraron tickets con los filtros aplicados.'}
              </span>
            </div>
          </div>
        )}

        {/* ── Grid de cards ───────────────────────────────────── */}
        {!isLoading && !isError && filtered.length > 0 && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {paginated.map((t) => (
                <TicketCard key={t.uuid_ticket} ticket={t} />
              ))}
            </div>

            {/* ── Paginación ──────────────────────────────────── */}
            <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-lg border border-stone-200 bg-white px-5 py-3 shadow-sm sm:flex-row">
              <div className="text-xs text-stone-500">
                Mostrando {rangeStart}–{rangeEnd} de {filtered.length} ticket
                {filtered.length !== 1 ? 's' : ''}
              </div>

              <div className="flex items-center gap-1 text-xs text-stone-500">
                Página {currentPage} de {totalPages}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded border border-stone-300 bg-white text-stone-600 transition-colors hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Icon name="chevron-left" className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="flex h-8 w-8 items-center justify-center rounded border border-stone-300 bg-white text-stone-600 transition-colors hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Icon name="chevron-right" className="h-4 w-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ─── Card component ──────────────────────────────────────── */
function TicketCard({ ticket }: { ticket: Ticket }) {
  const estado =
    ESTADO_STYLE[ticket.estado.nombre_estado.toUpperCase()] ?? {
      label: ticket.estado.nombre_estado,
      badge: FALLBACK_BADGE,
      dot: 'bg-stone-400',
    };
  const prioridadBadge =
    PRIORIDAD_BADGE[ticket.prioridad.nombre_prioridad.toUpperCase()] ??
    FALLBACK_BADGE;

  const slaInfo = getTimeRemaining(ticket.fecha_vencimiento_sla);
  const isCritica = ticket.prioridad.nombre_prioridad.toUpperCase() === 'CRITICA';
  const isPendiente = ticket.estado.nombre_estado.toUpperCase() === 'PENDIENTE' || ticket.prioridad.nombre_prioridad.toUpperCase() === 'PENDIENTE';
  const showSla = !isPendiente && ticket.estado.nombre_estado !== 'Finalizado' && ticket.estado.nombre_estado !== 'Por_Validar';

  return (
    <Link 
      to={`/tickets/${ticket.uuid_ticket}`}
      className={`flex flex-col rounded-lg border bg-white p-5 shadow-sm transition-shadow hover:shadow-md ${
        isCritica && showSla 
          ? 'border-red-400 shadow-[0_0_8px_rgba(239,68,68,0.5)] relative overflow-hidden' 
          : 'border-stone-200'
      }`}
    >
      {isCritica && showSla && (
        <div className="absolute top-0 right-0 left-0 h-1 bg-red-500 animate-pulse" />
      )}
      
      {/* Badges: estado + prioridad */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${estado.badge}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${estado.dot}`} />
          {estado.label}
        </span>
        <span
          className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${prioridadBadge}`}
        >
          {ticket.prioridad.nombre_prioridad}
        </span>
      </div>

      {/* Título + descripción */}
      <h3 className="line-clamp-2 text-base font-semibold text-stone-900">
        {ticket.titulo}
      </h3>
      <p className="mt-1.5 line-clamp-3 text-sm text-stone-500">
        {ticket.descripcion}
      </p>

      {/* Categorías */}
      {ticket.categorias_ticket.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {ticket.categorias_ticket.map((ct) => (
            <span
              key={ct.id_categorias_ticket}
              className="inline-block rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700"
            >
              {ct.categoria.nombre_categoria}
            </span>
          ))}
        </div>
      )}

      {/* Ubicación y SLA */}
      <div className="mt-3 space-y-1.5">
        {ticket.ubicacion_texto && (
          <div className="flex items-center gap-1 text-xs text-stone-400">
            <Icon name="factory" className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{ticket.ubicacion_texto}</span>
          </div>
        )}
        
        {showSla && ticket.fecha_vencimiento_sla && (
          <div className={`flex items-center gap-1 text-xs ${slaInfo.colorClass}`}>
            <Icon name="clock" className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {slaInfo.text} <span className="font-normal text-stone-400">({slaInfo.exactDate})</span>
            </span>
          </div>
        )}
      </div>

      {/* Footer: creador + fecha */}
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-stone-100 pt-3">
        <span className="truncate text-xs text-stone-600">
          {ticket.creador.nombre} {ticket.creador.apellido}
        </span>
        <span className="shrink-0 text-xs text-stone-400">
          {formatDate(ticket.fecha_creacion)}
        </span>
      </div>
    </Link>
  );
}
