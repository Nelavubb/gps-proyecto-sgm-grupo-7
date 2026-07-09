import { useState, useMemo, useEffect } from 'react';
import {
  useUsuarios,
  useUpdateUsuario,
  useToggleActivo,
  useCreateUsuario,
} from '../hooks/useUsuarios';
import { useCategorias } from '../hooks/useCategorias';
import { useAuthStore } from '../store/authStore';
import Icon from '../components/Icon';
import Modal from '../components/Modal';
import UserForm from '../components/UserForm';
import type { UsuarioFilters, UsuarioListItem } from '../types/usuario';
import type { CreateUserFormValues, EditUserFormValues } from '../schemas/user.schema';
import type { CreateUsuarioPayload, UpdateUsuarioPayload } from '../services/usuarioService';

/* ─── Mapas de roles ──────────────────────────────────────── */
const ROLE_OPTIONS: { label: string; value: number | undefined }[] = [
  { label: 'Todos los roles', value: undefined },
  { label: 'SuperAdmin', value: 4 },
  { label: 'Administrador', value: 3 },
  { label: 'Técnico', value: 2 },
  { label: 'Usuario', value: 1 },
];

const ROLE_VALUES: Record<string, number> = {
  SUPERADMIN: 4,
  ADMIN: 3,
  TECNICO: 2,
  USUARIO: 1,
};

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
      {Array.from({ length: 8 }).map((_, i) => (
        <td key={i} className="px-5 py-4">
          <div className="h-4 rounded bg-stone-200" />
        </td>
      ))}
    </tr>
  );
}

/* ─── Main Page ───────────────────────────────────────────── */
export default function AdminUserManagementPage() {
  const currentUser = useAuthStore((s) => s.user);
  const currentUserRoleValue = currentUser
    ? ROLE_VALUES[currentUser.role?.toUpperCase()] || 1
    : 1;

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

  /* --- Modal state --- */
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editUser, setEditUser] = useState<UsuarioListItem | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  /* --- Mutations --- */
  const createMutation = useCreateUsuario();
  const updateMutation = useUpdateUsuario();
  const { mutate: toggleActivo } = useToggleActivo();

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

  /* --- Category options fetched from backend --- */
  const { data: categoriasData } = useCategorias();

  const allCategories = useMemo(() => {
    if (!categoriasData) return [];
    return categoriasData.map((c) => c.nombre_categoria).sort();
  }, [categoriasData]);

  /* --- Pagination helpers --- */
  const totalPages = data
    ? Math.max(1, Math.ceil(data.total / data.limit))
    : 1;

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

  /* --- Create handler --- */
  function handleCreate(values: CreateUserFormValues | EditUserFormValues) {
    setServerError(null);
    const payload: CreateUsuarioPayload = {
      nombre: values.nombre,
      apellido: values.apellido,
      email: values.email,
      password: values.password ?? '',
      telefono: values.telefono || undefined,
      id_rol: values.id_rol,
      categorias: values.categorias?.length ? values.categorias : undefined,
    };
    createMutation.mutate(payload, {
      onSuccess: () => setCreateModalOpen(false),
      onError: (err) => setServerError(extractErrorMessage(err)),
    });
  }

  /* --- Edit handler --- */
  function handleEdit(values: CreateUserFormValues | EditUserFormValues) {
    if (!editUser) return;
    setServerError(null);
    const v = values as EditUserFormValues;
    const payload: UpdateUsuarioPayload = {
      nombre: v.nombre,
      apellido: v.apellido,
      email: v.email,
      telefono: v.telefono || undefined,
      id_rol: v.id_rol,
      categorias: v.categorias?.length ? v.categorias : [],
    };
    if (v.password) payload.password = v.password;

    const activoChanged = v.activo !== editUser.activo;

    updateMutation.mutate(
      { uuid: editUser.uuid, payload },
      {
        onSuccess: () => {
          if (activoChanged) {
            toggleActivo({ uuid: editUser.uuid, activo: v.activo });
          }
          setEditUser(null);
        },
        onError: (err) => setServerError(extractErrorMessage(err)),
      },
    );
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

          <button
            type="button"
            onClick={() => {
              setServerError(null);
              setCreateModalOpen(true);
            }}
            className="flex items-center gap-2 rounded bg-emerald-700 px-5 py-3 text-sm font-semibold uppercase tracking-wider text-white transition-colors hover:bg-emerald-800"
          >
            <Icon name="user" className="h-4 w-4" />
            Crear usuario
          </button>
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
                    Teléfono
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
                  <th className="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wider text-stone-600">
                    Acciones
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
                      colSpan={8}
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
                      colSpan={8}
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
                    <UserRow
                      key={user.uuid}
                      user={user}
                      currentUserRoleValue={currentUserRoleValue}
                      onEdit={() => {
                        setServerError(null);
                        setEditUser(user);
                      }}
                    />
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

      {/* ── Create Modal ──────────────────────────────────────── */}
      <Modal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Crear usuario"
      >
        <UserForm
          mode="create"
          currentUserRoleValue={currentUserRoleValue}
          allCategories={allCategories}
          onSubmit={handleCreate}
          onCancel={() => setCreateModalOpen(false)}
          isPending={createMutation.isPending}
          serverError={serverError}
        />
      </Modal>

      {/* ── Edit Modal ────────────────────────────────────────── */}
      <Modal
        open={editUser !== null}
        onClose={() => setEditUser(null)}
        title="Editar usuario"
      >
        {editUser && (
          <UserForm
            mode="edit"
            currentUserRoleValue={currentUserRoleValue}
            allCategories={allCategories}
            initialData={editUser}
            onSubmit={handleEdit}
            onCancel={() => setEditUser(null)}
            isPending={updateMutation.isPending}
            serverError={serverError}
          />
        )}
      </Modal>
    </div>
  );
}

/* ─── Row component ──────────────────────────────────────── */
function UserRow({
  user,
  currentUserRoleValue,
  onEdit,
}: {
  user: UsuarioListItem;
  currentUserRoleValue: number;
  onEdit: () => void;
}) {
  const rolBadge =
    ROLE_BADGE[user.rol.nombre_rol?.toUpperCase()] ?? ROLE_BADGE.USUARIO;
  const userRoleValue =
    ROLE_VALUES[user.rol.nombre_rol?.toUpperCase()] || 1;
  const canEdit = currentUserRoleValue > userRoleValue;

  return (
    <tr className="transition-colors hover:bg-emerald-50/40">
      {/* Nombre */}
      <td className="whitespace-nowrap px-5 py-4">
        <p className="font-medium text-stone-900">
          {user.nombre} {user.apellido}
        </p>
      </td>

      {/* Teléfono */}
      <td className="whitespace-nowrap px-5 py-4 text-sm text-stone-600">
        {user.telefono ? (
          user.telefono
        ) : (
          <span className="text-xs italic text-stone-300">—</span>
        )}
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
        {user.rol.nombre_rol?.toUpperCase() === 'TECNICO' &&
        user.categorias.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {user.categorias.map((cat) => (
              <span
                key={cat.id}
                className="inline-block rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700"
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
          <span className="inline-flex items-center gap-1 rounded-full border border-green-200 bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
            Activo
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-100 px-2.5 py-0.5 text-xs font-semibold text-stone-500">
            <span className="h-1.5 w-1.5 rounded-full bg-stone-400" />
            Inactivo
          </span>
        )}
      </td>

      {/* Fecha de registro */}
      <td className="whitespace-nowrap px-5 py-4 text-xs text-stone-500">
        {formatDate(user.fecha_registro)}
      </td>

      {/* Acciones */}
      <td className="whitespace-nowrap px-5 py-4 text-center text-sm">
        {canEdit && (
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={onEdit}
              className="rounded p-1.5 text-stone-400 transition-colors hover:bg-emerald-50 hover:text-emerald-600"
              title="Editar"
            >
              <Icon name="edit" className="h-4 w-4" />
            </button>
          </div>
        )}
      </td>
    </tr>
  );
}

/* ─── Helpers ─────────────────────────────────────────────── */
function extractErrorMessage(err: unknown): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const response = (err as { response?: { data?: { message?: string | string[] } } }).response;
    const msg = response?.data?.message;
    if (Array.isArray(msg)) return msg[0];
    if (typeof msg === 'string') return msg;
  }
  return 'Ocurrió un error inesperado.';
}
