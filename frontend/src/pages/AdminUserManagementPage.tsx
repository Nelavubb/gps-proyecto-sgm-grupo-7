import { useState, useMemo, useEffect } from 'react';
import { useUsuarios } from '../hooks/useUsuarios';
import Icon from '../components/Icon';
import type { UsuarioFilters, UsuarioListItem } from '../types/usuario';

/* ─── Mapas de roles ──────────────────────────────────────── */
const ROLE_OPTIONS: { label: string; value: number | undefined }[] = [
  { label: 'Todos los roles', value: undefined },
  { label: 'SuperAdmin', value: 1 },
  { label: 'Administrador', value: 2 },
  { label: 'Técnico', value: 3 },
  { label: 'Usuario', value: 4 },
];

const ROLE_BADGE: Record<string, string> = {
  SUPERADMIN:
    'bg-purple-100 text-purple-800 border border-purple-200',
  ADMIN:
    'bg-blue-100 text-blue-800 border border-blue-200',
  TECNICO:
    'bg-amber-100 text-amber-800 border border-amber-200',
  USUARIO:
    'bg-stone-100 text-stone-700 border border-stone-200',
};

const STATUS_OPTIONS: { label: string; value: boolean | undefined }[] = [
  { label: 'Todos', value: undefined },
  { label: 'Activo', value: true },
  { label: 'Inactivo', value: false },
];

const PAGE_SIZE_OPTIONS = [10, 20, 50];

/* ─── Helpers ─────────────────────────────────────────────── */
function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-CL', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/* ─── Skeleton rows ───────────────────────────────────────── */
function SkeletonRow() {
  return (
    <tr className="animate-pulse">
      {Array.from({ length: 6 }).map((_, i) => (
        <td key={i} className="px-5 py-4">
          <div className="h-4 rounded bg-stone-200" />
        </td>
      ))}
    </tr>
  );
}

/* ─── Main Page ───────────────────────────────────────────── */
export default function AdminUserManagementPage() {
  /* --- Filter state --- */
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedRol, setSelectedRol] = useState<number | undefined>(undefined);
  const [selectedStatus, setSelectedStatus] = useState<boolean | undefined>(
    undefined,
  );
  const [selectedCategoria, setSelectedCategoria] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  /* Debounce the search input */
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  /* Reset page when filters change */
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage(1);
  }, [selectedRol, selectedStatus, selectedCategoria]);

  /* --- Build API filters --- */
  const apiFilters: UsuarioFilters = useMemo(() => {
    const f: UsuarioFilters = { page, limit };
    if (debouncedSearch) f.q = debouncedSearch;
    if (selectedRol !== undefined) f.id_rol = selectedRol;
    if (selectedStatus !== undefined) f.activo = selectedStatus;
    return f;
  }, [debouncedSearch, selectedRol, selectedStatus, page, limit]);

  const { data, isLoading, isError } = useUsuarios(apiFilters);

  /* --- Client-side category filter --- */
  const filteredData: UsuarioListItem[] = useMemo(() => {
    if (!data?.data) return [];
    if (!selectedCategoria) return data.data;
    return data.data.filter((u) =>
      u.categorias.some(
        (c) =>
          c.nombre.toLowerCase().includes(selectedCategoria.toLowerCase()),
      ),
    );
  }, [data, selectedCategoria]);

  /* --- Category options extracted from current data --- */
  const allCategories = useMemo(() => {
    if (!data?.data) return [];
    const set = new Set<string>();
    data.data.forEach((u) => u.categorias.forEach((c) => set.add(c.nombre)));
    return Array.from(set).sort();
  }, [data]);

  /* --- Pagination helpers --- */
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  const hasActiveFilters =
    debouncedSearch ||
    selectedRol !== undefined ||
    selectedStatus !== undefined ||
    selectedCategoria;

  function clearFilters() {
    setSearchInput('');
    setDebouncedSearch('');
    setSelectedRol(undefined);
    setSelectedStatus(undefined);
    setSelectedCategoria('');
    setPage(1);
  }

  /* ─────────────────────────────────────────────────────────── */
  return (
    <div className="min-h-screen bg-stone-100">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* ── Header ──────────────────────────────────────────── */}
        <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-700 text-white">
                <Icon name="users" className="h-5 w-5" />
              </span>
              <h1 className="text-2xl font-bold tracking-tight text-stone-900">
                Gestión de Usuarios
              </h1>
            </div>
            <p className="mt-1 pl-[52px] text-sm text-stone-500">
              {data
                ? `${data.total} usuario${data.total !== 1 ? 's' : ''} registrado${data.total !== 1 ? 's' : ''}`
                : 'Cargando...'}
            </p>
          </div>
        </div>

        {/* ── Filters ─────────────────────────────────────────── */}
        <div className="mb-6 rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
            <Icon name="filter" className="h-4 w-4" />
            Filtros
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {/* Search */}
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400">
                <Icon name="search" className="h-4 w-4" />
              </span>
              <input
                id="filter-search"
                type="text"
                placeholder="Buscar por nombre, apellido o correo..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full rounded-md border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>

            {/* Role select */}
            <select
              id="filter-rol"
              value={selectedRol ?? ''}
              onChange={(e) =>
                setSelectedRol(
                  e.target.value === '' ? undefined : Number(e.target.value),
                )
              }
              className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            >
              {ROLE_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.value ?? ''}>
                  {opt.label}
                </option>
              ))}
            </select>

            {/* Category select */}
            <select
              id="filter-categoria"
              value={selectedCategoria}
              onChange={(e) => setSelectedCategoria(e.target.value)}
              className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            >
              <option value="">Todas las especialidades</option>
              {allCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            {/* Status select */}
            <select
              id="filter-estado"
              value={
                selectedStatus === undefined ? '' : String(selectedStatus)
              }
              onChange={(e) =>
                setSelectedStatus(
                  e.target.value === ''
                    ? undefined
                    : e.target.value === 'true',
                )
              }
              className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option
                  key={opt.label}
                  value={opt.value === undefined ? '' : String(opt.value)}
                >
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Clear filters */}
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

        {/* ── Table ───────────────────────────────────────────── */}
        <div className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50">
                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-stone-600">
                    Nombre
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-stone-600">
                    Correo
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-stone-600">
                    Rol
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-stone-600">
                    Especialidades
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-stone-600">
                    Estado
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-stone-600">
                    Registro
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {isLoading &&
                  Array.from({ length: 5 }).map((_, i) => (
                    <SkeletonRow key={i} />
                  ))}

                {!isLoading && isError && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-12 text-center text-sm text-red-500"
                    >
                      Ocurrió un error al cargar los usuarios. Intenta de
                      nuevo.
                    </td>
                  </tr>
                )}

                {!isLoading && !isError && filteredData.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-12 text-center text-sm text-stone-400"
                    >
                      <div className="flex flex-col items-center gap-2">
                        <Icon
                          name="users"
                          className="h-10 w-10 text-stone-300"
                        />
                        <span>
                          No se encontraron usuarios con los filtros
                          aplicados.
                        </span>
                      </div>
                    </td>
                  </tr>
                )}

                {!isLoading &&
                  !isError &&
                  filteredData.map((user) => (
                    <UserRow key={user.uuid} user={user} />
                  ))}
              </tbody>
            </table>
          </div>

          {/* ── Pagination ──────────────────────────────────────── */}
          {data && data.total > 0 && (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-stone-200 bg-stone-50 px-5 py-3 sm:flex-row">
              <div className="flex items-center gap-2 text-xs text-stone-500">
                <span>Mostrar</span>
                <select
                  id="page-size"
                  value={limit}
                  onChange={(e) => {
                    setLimit(Number(e.target.value));
                    setPage(1);
                  }}
                  className="rounded border border-stone-300 bg-white px-2 py-1 text-xs focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
                >
                  {PAGE_SIZE_OPTIONS.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
                <span>por página</span>
              </div>

              <div className="flex items-center gap-1 text-xs text-stone-500">
                Página {page} de {totalPages}
                <span className="mx-1 text-stone-300">|</span>
                {data.total} resultado{data.total !== 1 && 's'}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded border border-stone-300 bg-white text-stone-600 transition-colors hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Icon name="chevron-left" className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(totalPages, p + 1))
                  }
                  className="flex h-8 w-8 items-center justify-center rounded border border-stone-300 bg-white text-stone-600 transition-colors hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Icon name="chevron-right" className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── Row component ──────────────────────────────────────── */
function UserRow({ user }: { user: UsuarioListItem }) {
  const rolBadge =
    ROLE_BADGE[user.rol.nombre_rol] ?? ROLE_BADGE.USUARIO;

  return (
    <tr className="transition-colors hover:bg-emerald-50/40">
      {/* Nombre */}
      <td className="whitespace-nowrap px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-semibold uppercase text-emerald-800">
            {user.nombre[0]}
            {user.apellido[0]}
          </span>
          <div>
            <p className="font-medium text-stone-900">
              {user.nombre} {user.apellido}
            </p>
            {user.telefono && (
              <p className="text-xs text-stone-400">{user.telefono}</p>
            )}
          </div>
        </div>
      </td>

      {/* Correo */}
      <td className="whitespace-nowrap px-5 py-4 text-stone-600">
        {user.email}
      </td>

      {/* Rol */}
      <td className="whitespace-nowrap px-5 py-4">
        <span
          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${rolBadge}`}
        >
          {user.rol.nombre_rol}
        </span>
      </td>

      {/* Especialidades */}
      <td className="px-5 py-4">
        {user.categorias.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {user.categorias.map((cat) => (
              <span
                key={cat.uuid}
                className="inline-block rounded bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 border border-emerald-200"
              >
                {cat.nombre}
              </span>
            ))}
          </div>
        ) : (
          <span className="text-xs italic text-stone-300">—</span>
        )}
      </td>

      {/* Estado */}
      <td className="whitespace-nowrap px-5 py-4">
        {user.activo ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800 border border-green-200">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
            Activo
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold text-stone-500 border border-stone-200">
            <span className="h-1.5 w-1.5 rounded-full bg-stone-400" />
            Inactivo
          </span>
        )}
      </td>

      {/* Fecha de registro */}
      <td className="whitespace-nowrap px-5 py-4 text-xs text-stone-500">
        {formatDate(user.fecha_registro)}
      </td>
    </tr>
  );
}
