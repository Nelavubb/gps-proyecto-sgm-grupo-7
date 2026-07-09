import { useState } from 'react';
import {
  useCategorias,
  useCreateCategoria,
  useUpdateCategoria,
} from '../hooks/useCategorias';
import {
  useUbicaciones,
  useCreateUbicacion,
  useUpdateUbicacion,
} from '../hooks/useUbicaciones';
import {
  usePrioridades,
  useCreatePrioridad,
  useUpdatePrioridad,
} from '../hooks/usePrioridades';
import Icon from '../components/Icon';
import Modal from '../components/Modal';
import CategoriaForm from '../components/CategoriaForm';
import UbicacionForm from '../components/UbicacionForm';
import PrioridadForm from '../components/PrioridadForm';
import type { Categoria } from '../services/categoriaService';
import type { Ubicacion } from '../services/ubicacionService';
import type { PrioridadTicket } from '../types/ticket';
import type { CategoriaFormValues, UbicacionFormValues, PrioridadFormValues } from '../schemas/config.schema';

type TabKey = 'categorias' | 'ubicaciones' | 'prioridades';

function extractErrorMessage(err: unknown): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const response = (err as { response?: { data?: { message?: string | string[] } } }).response;
    const msg = response?.data?.message;
    if (Array.isArray(msg)) return msg[0];
    if (typeof msg === 'string') return msg;
  }
  return 'Ocurrió un error inesperado.';
}

export default function AdminConfigPage() {
  const [activeTab, setActiveTab] = useState<TabKey>('categorias');

  return (
    <div className="min-h-screen bg-stone-100">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-700 text-white">
              <Icon name="settings" className="h-5 w-5" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-stone-900">
              Administración
            </h1>
          </div>
          <p className="mt-1 pl-[52px] text-sm text-stone-500">
            Administra las categorías, ubicaciones y prioridades disponibles en el sistema.
          </p>
        </div>

        {/* Tabs */}
        <div className="mb-6 flex gap-1 rounded-lg border border-stone-200 bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab('categorias')}
            className={`flex-1 rounded-md px-4 py-2.5 text-sm font-semibold transition-colors ${
              activeTab === 'categorias'
                ? 'bg-emerald-700 text-white'
                : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            Categorías
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ubicaciones')}
            className={`flex-1 rounded-md px-4 py-2.5 text-sm font-semibold transition-colors ${
              activeTab === 'ubicaciones'
                ? 'bg-emerald-700 text-white'
                : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            Ubicaciones
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('prioridades')}
            className={`flex-1 rounded-md px-4 py-2.5 text-sm font-semibold transition-colors ${
              activeTab === 'prioridades'
                ? 'bg-emerald-700 text-white'
                : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            Prioridades
          </button>
        </div>

        {activeTab === 'categorias' && <CategoriasTab />}
        {activeTab === 'ubicaciones' && <UbicacionesTab />}
        {activeTab === 'prioridades' && <PrioridadesTab />}
      </div>
    </div>
  );
}

/* ─── Categorías Tab ──────────────────────────────────────── */
function CategoriasTab() {
  const { data: categorias, isLoading, isError } = useCategorias();
  const createMutation = useCreateCategoria();
  const updateMutation = useUpdateCategoria();

  const [createOpen, setCreateOpen] = useState(false);
  const [editItem, setEditItem] = useState<Categoria | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  function handleCreate(values: CategoriaFormValues) {
    setServerError(null);
    createMutation.mutate(
      {
        nombre_categoria: values.nombre_categoria,
        descripcion: values.descripcion || undefined,
      },
      {
        onSuccess: () => setCreateOpen(false),
        onError: (err) => setServerError(extractErrorMessage(err)),
      },
    );
  }

  function handleEdit(values: CategoriaFormValues) {
    if (!editItem) return;
    setServerError(null);
    updateMutation.mutate(
      {
        id: editItem.id_categoria,
        payload: {
          nombre_categoria: values.nombre_categoria,
          descripcion: values.descripcion || undefined,
        },
      },
      {
        onSuccess: () => setEditItem(null),
        onError: (err) => setServerError(extractErrorMessage(err)),
      },
    );
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <button
          type="button"
          onClick={() => {
            setServerError(null);
            setCreateOpen(true);
          }}
          className="flex items-center gap-2 rounded bg-emerald-700 px-5 py-3 text-sm font-semibold uppercase tracking-wider text-white transition-colors hover:bg-emerald-800"
        >
          <Icon name="ticket" className="h-4 w-4" />
          Nueva categoría
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50">
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-stone-600">
                  Nombre
                </th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-stone-600">
                  Descripción
                </th>
                <th className="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wider text-stone-600">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {isLoading && (
                <tr>
                  <td colSpan={3} className="px-5 py-8 text-center text-sm text-stone-400">
                    Cargando...
                  </td>
                </tr>
              )}
              {isError && (
                <tr>
                  <td colSpan={3} className="px-5 py-8 text-center text-sm text-red-500">
                    Error al cargar categorías.
                  </td>
                </tr>
              )}
              {!isLoading && !isError && categorias?.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-5 py-8 text-center text-sm text-stone-400">
                    No hay categorías registradas.
                  </td>
                </tr>
              )}
              {categorias?.map((cat) => (
                <tr key={cat.id_categoria} className="transition-colors hover:bg-emerald-50/40">
                  <td className="whitespace-nowrap px-5 py-4 font-medium text-stone-900">
                    {cat.nombre_categoria}
                  </td>
                  <td className="px-5 py-4 text-stone-600">
                    {cat.descripcion ?? <span className="text-xs italic text-stone-300">—</span>}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setServerError(null);
                        setEditItem(cat);
                      }}
                      className="rounded p-1.5 text-stone-400 transition-colors hover:bg-emerald-50 hover:text-emerald-600"
                      title="Editar"
                    >
                      <Icon name="edit" className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Nueva categoría">
        <CategoriaForm
          onSubmit={handleCreate}
          onCancel={() => setCreateOpen(false)}
          isPending={createMutation.isPending}
          serverError={serverError}
        />
      </Modal>

      <Modal open={editItem !== null} onClose={() => setEditItem(null)} title="Editar categoría">
        {editItem && (
          <CategoriaForm
            initialData={editItem}
            onSubmit={handleEdit}
            onCancel={() => setEditItem(null)}
            isPending={updateMutation.isPending}
            serverError={serverError}
          />
        )}
      </Modal>
    </>
  );
}

/* ─── Ubicaciones Tab ─────────────────────────────────────── */
function UbicacionesTab() {
  const { data: ubicaciones, isLoading, isError } = useUbicaciones();
  const createMutation = useCreateUbicacion();
  const updateMutation = useUpdateUbicacion();

  const [createOpen, setCreateOpen] = useState(false);
  const [editItem, setEditItem] = useState<Ubicacion | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  function handleCreate(values: UbicacionFormValues) {
    setServerError(null);
    createMutation.mutate(values.nombre, {
      onSuccess: () => setCreateOpen(false),
      onError: (err) => setServerError(extractErrorMessage(err)),
    });
  }

  function handleEdit(values: UbicacionFormValues) {
    if (!editItem) return;
    setServerError(null);
    updateMutation.mutate(
      { id: editItem.id_ubicacion, nombre: values.nombre },
      {
        onSuccess: () => setEditItem(null),
        onError: (err) => setServerError(extractErrorMessage(err)),
      },
    );
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <button
          type="button"
          onClick={() => {
            setServerError(null);
            setCreateOpen(true);
          }}
          className="flex items-center gap-2 rounded bg-emerald-700 px-5 py-3 text-sm font-semibold uppercase tracking-wider text-white transition-colors hover:bg-emerald-800"
        >
          <Icon name="ticket" className="h-4 w-4" />
          Nueva ubicación
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50">
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-stone-600">
                  Nombre
                </th>
                <th className="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wider text-stone-600">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {isLoading && (
                <tr>
                  <td colSpan={2} className="px-5 py-8 text-center text-sm text-stone-400">
                    Cargando...
                  </td>
                </tr>
              )}
              {isError && (
                <tr>
                  <td colSpan={2} className="px-5 py-8 text-center text-sm text-red-500">
                    Error al cargar ubicaciones.
                  </td>
                </tr>
              )}
              {!isLoading && !isError && ubicaciones?.length === 0 && (
                <tr>
                  <td colSpan={2} className="px-5 py-8 text-center text-sm text-stone-400">
                    No hay ubicaciones registradas.
                  </td>
                </tr>
              )}
              {ubicaciones?.map((ub) => (
                <tr key={ub.id_ubicacion} className="transition-colors hover:bg-emerald-50/40">
                  <td className="whitespace-nowrap px-5 py-4 font-medium text-stone-900">
                    {ub.nombre}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setServerError(null);
                        setEditItem(ub);
                      }}
                      className="rounded p-1.5 text-stone-400 transition-colors hover:bg-emerald-50 hover:text-emerald-600"
                      title="Editar"
                    >
                      <Icon name="edit" className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Nueva ubicación">
        <UbicacionForm
          onSubmit={handleCreate}
          onCancel={() => setCreateOpen(false)}
          isPending={createMutation.isPending}
          serverError={serverError}
        />
      </Modal>

      <Modal open={editItem !== null} onClose={() => setEditItem(null)} title="Editar ubicación">
        {editItem && (
          <UbicacionForm
            initialData={editItem}
            onSubmit={handleEdit}
            onCancel={() => setEditItem(null)}
            isPending={updateMutation.isPending}
            serverError={serverError}
          />
        )}
      </Modal>
    </>
  );
}

/* ─── Prioridades Tab ──────────────────────────────────────── */
function PrioridadesTab() {
  const { data: prioridades, isLoading, isError } = usePrioridades();
  const createMutation = useCreatePrioridad();
  const updateMutation = useUpdatePrioridad();

  const [createOpen, setCreateOpen] = useState(false);
  const [editItem, setEditItem] = useState<PrioridadTicket | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  function handleCreate(values: PrioridadFormValues) {
    setServerError(null);
    createMutation.mutate(
      {
        nombre_prioridad: values.nombre_prioridad,
        tiempo_sla_horas: values.tiempo_sla_horas,
      },
      {
        onSuccess: () => setCreateOpen(false),
        onError: (err) => setServerError(extractErrorMessage(err)),
      },
    );
  }

  function handleEdit(values: PrioridadFormValues) {
    if (!editItem) return;
    setServerError(null);
    updateMutation.mutate(
      {
        id: editItem.id_prioridad,
        payload: {
          nombre_prioridad: values.nombre_prioridad,
          tiempo_sla_horas: values.tiempo_sla_horas,
        },
      },
      {
        onSuccess: () => setEditItem(null),
        onError: (err) => setServerError(extractErrorMessage(err)),
      },
    );
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <button
          type="button"
          onClick={() => {
            setServerError(null);
            setCreateOpen(true);
          }}
          className="flex items-center gap-2 rounded bg-emerald-700 px-5 py-3 text-sm font-semibold uppercase tracking-wider text-white transition-colors hover:bg-emerald-800"
        >
          <Icon name="ticket" className="h-4 w-4" />
          Nueva prioridad
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50">
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-stone-600">
                  Nombre
                </th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-stone-600">
                  SLA (horas)
                </th>
                <th className="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wider text-stone-600">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {isLoading && (
                <tr>
                  <td colSpan={3} className="px-5 py-8 text-center text-sm text-stone-400">
                    Cargando...
                  </td>
                </tr>
              )}
              {isError && (
                <tr>
                  <td colSpan={3} className="px-5 py-8 text-center text-sm text-red-500">
                    Error al cargar prioridades.
                  </td>
                </tr>
              )}
              {!isLoading && !isError && prioridades?.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-5 py-8 text-center text-sm text-stone-400">
                    No hay prioridades registradas.
                  </td>
                </tr>
              )}
              {prioridades?.map((p) => (
                <tr key={p.id_prioridad} className="transition-colors hover:bg-emerald-50/40">
                  <td className="whitespace-nowrap px-5 py-4 font-medium text-stone-900">
                    {p.nombre_prioridad}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-stone-600">
                    {p.tiempo_sla_horas}h
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setServerError(null);
                        setEditItem(p);
                      }}
                      className="rounded p-1.5 text-stone-400 transition-colors hover:bg-emerald-50 hover:text-emerald-600"
                      title="Editar"
                    >
                      <Icon name="edit" className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Nueva prioridad">
        <PrioridadForm
          onSubmit={handleCreate}
          onCancel={() => setCreateOpen(false)}
          isPending={createMutation.isPending}
          serverError={serverError}
        />
      </Modal>

      <Modal open={editItem !== null} onClose={() => setEditItem(null)} title="Editar prioridad">
        {editItem && (
          <PrioridadForm
            initialData={editItem}
            onSubmit={handleEdit}
            onCancel={() => setEditItem(null)}
            isPending={updateMutation.isPending}
            serverError={serverError}
          />
        )}
      </Modal>
    </>
  );
}
