import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useNavigate, useLocation } from 'react-router-dom';
import { createTicketSchema } from '../schemas/ticket.schema';
import type { CreateTicketFormValues } from '../schemas/ticket.schema';
import { ticketService } from '../services/ticketService';
import { useUbicaciones, useCreateUbicacion } from '../hooks/useUbicaciones';
import { useCreateCategoria } from '../hooks/useCategorias';
import { useAuthStore } from '../store/authStore';
import Input from '../components/Input';
import Button from '../components/Button';
import { useState, useEffect } from 'react';

export default function CreateTicketPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = location.state?.from || '/dashboard';
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [archivos, setArchivos] = useState<File[]>([]);
  const [evidenciaError, setEvidenciaError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPERADMIN';

  // Modales de creación rápida (solo admin/superadmin)
  const [showUbicacionModal, setShowUbicacionModal] = useState(false);
  const [nuevaUbicacion, setNuevaUbicacion] = useState('');
  const [showCategoriaModal, setShowCategoriaModal] = useState(false);
  const [nuevaCategoria, setNuevaCategoria] = useState('');
  const [crearError, setCrearError] = useState<string | null>(null);

  const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10MB
  const MAX_FILES = 10;

  // Lógica compartida por el input y por arrastrar/soltar: filtra tipo/tamaño,
  // respeta el máximo de archivos y publica los errores debajo de las miniaturas.
  const agregarArchivos = (seleccionados: File[]) => {
    const validos = seleccionados.filter(
      (f) =>
        (f.type.startsWith('image/') || f.type.startsWith('video/')) &&
        f.size <= MAX_FILE_BYTES,
    );

    const errores: string[] = [];
    if (validos.length < seleccionados.length) {
      errores.push('Solo se aceptan imágenes o videos de hasta 10MB.');
    }

    const espacioLibre = Math.max(0, MAX_FILES - archivos.length);
    const aAgregar = validos.slice(0, espacioLibre);
    if (validos.length > espacioLibre) {
      errores.push(`Máximo ${MAX_FILES} archivos por ticket.`);
    }

    setEvidenciaError(errores.length > 0 ? errores.join(' ') : null);
    if (aAgregar.length > 0) {
      setArchivos((prev) => [...prev, ...aAgregar]);
    }
  };

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    agregarArchivos(Array.from(e.target.files ?? []));
    e.target.value = ''; // permite volver a seleccionar el mismo archivo
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    agregarArchivos(Array.from(e.dataTransfer.files ?? []));
  };

  const removeArchivo = (idx: number) => {
    setEvidenciaError(null);
    setArchivos((prev) => prev.filter((_, i) => i !== idx));
  };

  // Fetch Categorías
  const { data: categorias, isLoading: isLoadingCats } = useQuery({
    queryKey: ['categorias'],
    queryFn: ticketService.getCategorias,
  });

  // Fetch Ubicaciones
  const { data: ubicaciones, isLoading: isLoadingUbicaciones } = useUbicaciones();

  // Fetch Prioridades
  const { data: prioridades, isLoading: isLoadingPrios } = useQuery({
    queryKey: ['prioridades'],
    queryFn: ticketService.getPrioridades,
  });

  // Fetch Estados (solo para preseleccionar "Pendiente", ya que lo exige la API)
  const { data: estados, isLoading: isLoadingEstados } = useQuery({
    queryKey: ['estados'],
    queryFn: ticketService.getEstados,
  });

  const {
    register,
    handleSubmit,
    control,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<CreateTicketFormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(createTicketSchema) as any,
    defaultValues: {
      titulo: '',
      descripcion: '',
      id_ubicacion: undefined as unknown as number,
      ids_categorias: [],
    },
  });

  const { mutateAsync: createUbicacionAsync, isPending: creandoUbicacion } =
    useCreateUbicacion();
  const { mutateAsync: createCategoriaAsync, isPending: creandoCategoria } =
    useCreateCategoria();

  const handleCrearUbicacion = async () => {
    const nombre = nuevaUbicacion.trim();
    if (!nombre) return;
    try {
      const ub = await createUbicacionAsync(nombre);
      setValue('id_ubicacion', ub.id_ubicacion, { shouldValidate: true });
      setShowUbicacionModal(false);
      setNuevaUbicacion('');
      setCrearError(null);
    } catch (err) {
      const msg = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message;
      setCrearError(msg || 'No se pudo crear la ubicación.');
    }
  };

  const handleCrearCategoria = async () => {
    const nombre = nuevaCategoria.trim();
    if (!nombre) return;
    try {
      const cat = await createCategoriaAsync({ nombre_categoria: nombre });
      const actuales = getValues('ids_categorias');
      setValue('ids_categorias', [...actuales, cat.id_categoria], {
        shouldValidate: true,
      });
      setShowCategoriaModal(false);
      setNuevaCategoria('');
      setCrearError(null);
    } catch (err) {
      const msg = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message;
      setCrearError(msg || 'No se pudo crear la categoría.');
    }
  };

  useEffect(() => {
    if (estados && estados.length > 0) {
      // Find 'Pendiente' or use the first one
      const pendiente = estados.find(e => e.nombre_estado.toLowerCase() === 'pendiente');
      setValue('id_estado', pendiente ? pendiente.id_estado : estados[0].id_estado);
    }
    if (prioridades && prioridades.length > 0) {
      // Find 'Pendiente' priority or use the first one
      const pendiente = prioridades.find(p => p.nombre_prioridad.toLowerCase() === 'pendiente');
      setValue('id_prioridad', pendiente ? pendiente.id_prioridad : prioridades[0].id_prioridad);
    }
  }, [estados, prioridades, setValue]);

  const mutation = useMutation({
    mutationFn: async (data: CreateTicketFormValues) => {
      const ticket = await ticketService.createTicket(data);
      // Si el usuario adjuntó fotos/videos, se suben al ticket recién creado.
      if (archivos.length > 0 && ticket?.uuid_ticket) {
        await ticketService.uploadEvidencias(ticket.uuid_ticket, archivos);
      }
      return ticket;
    },
    onSuccess: () => {
      navigate(returnTo);
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onError: (error: any) => {
      setErrorMsg(
        error?.response?.data?.message ||
        'Error al crear el ticket. Por favor intente de nuevo.',
      );
    },
  });

  const onSubmit = (data: CreateTicketFormValues) => {
    mutation.mutate(data);
  };

  const isPageLoading = isLoadingCats || isLoadingPrios || isLoadingEstados || isLoadingUbicaciones;

  if (isPageLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-gray-500">Cargando formulario...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          Crear Nuevo Ticket
        </h1>
        <p className="mt-2 text-sm text-gray-600">
          Reporte una nueva incidencia o solicitud de mantenimiento.
        </p>
      </div>

      <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-gray-900/5">
        <form onSubmit={handleSubmit(onSubmit)} className="p-6 sm:p-8 space-y-6">
          {errorMsg && (
            <div className="rounded-md bg-red-50 p-4">
              <div className="flex">
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-red-800">Error</h3>
                  <div className="mt-2 text-sm text-red-700">
                    <p>{errorMsg}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Título */}
          <Input
            label="Título del Problema"
            type="text"
            id="titulo"
            iconName="edit"
            placeholder="Ej. Fuga de agua en el baño del primer piso"
            error={errors.titulo?.message}
            {...register('titulo')}
          />

          {/* Descripción */}
          <div>
            <label
              htmlFor="descripcion"
              className="block text-sm font-medium leading-6 text-gray-900"
            >
              Descripción detallada
            </label>
            <div className="mt-2">
              <textarea
                id="descripcion"
                rows={4}
                className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6 px-3"
                placeholder="Describa el problema con el mayor detalle posible..."
                {...register('descripcion')}
              />
            </div>
            {errors.descripcion && (
              <p className="mt-2 text-sm text-red-600">
                {errors.descripcion.message}
              </p>
            )}
          </div>

          {/* Ubicación */}
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="id_ubicacion"
                className="block text-sm font-medium leading-6 text-gray-900"
              >
                Ubicación
              </label>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setCrearError(null);
                    setShowUbicacionModal(true);
                  }}
                  className="text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  + Nueva ubicación
                </button>
              )}
            </div>
            <div className="mt-2">
              <select
                id="id_ubicacion"
                className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6 px-3 bg-white h-[38px]"
                {...register('id_ubicacion', { valueAsNumber: true })}
              >
                <option value="">Seleccione una ubicación...</option>
                {ubicaciones?.map((ub) => (
                  <option key={ub.id_ubicacion} value={ub.id_ubicacion}>
                    {ub.nombre}
                  </option>
                ))}
              </select>
            </div>
            {errors.id_ubicacion && (
              <p className="mt-2 text-sm text-red-600">
                {errors.id_ubicacion.message}
              </p>
            )}
          </div>

          {/* Categorías (Multi-select) */}
          <div>
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium leading-6 text-gray-900">
                Categorías
              </label>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setCrearError(null);
                    setShowCategoriaModal(true);
                  }}
                  className="text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  + Nueva categoría
                </button>
              )}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 rounded-md border-0 py-2 px-3 ring-1 ring-inset ring-gray-300 sm:grid-cols-3">
              {categorias?.map((cat) => (
                <label
                  key={cat.id_categoria}
                  className="flex cursor-pointer items-center gap-2 text-sm text-gray-700"
                >
                  <Controller
                    name="ids_categorias"
                    control={control}
                    render={({ field }) => (
                      <input
                        type="checkbox"
                        checked={field.value.includes(cat.id_categoria)}
                        onChange={() => {
                          const current = field.value;
                          field.onChange(
                            current.includes(cat.id_categoria)
                              ? current.filter((id) => id !== cat.id_categoria)
                              : [...current, cat.id_categoria],
                          );
                        }}
                        className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                    )}
                  />
                  {cat.nombre_categoria}
                </label>
              ))}
            </div>
            {errors.ids_categorias && (
              <p className="mt-2 text-sm text-red-600">
                {errors.ids_categorias.message}
              </p>
            )}
          </div>

          {/* Estado Inicial y Prioridad (Ocultos o preseleccionados) */}
          <div className="hidden">
            <Controller
              name="id_estado"
              control={control}
              defaultValue={estados?.[0]?.id_estado}
              render={({ field }) => (
                <input type="hidden" value={field.value} />
              )}
            />
            <Controller
              name="id_prioridad"
              control={control}
              defaultValue={prioridades?.[0]?.id_prioridad}
              render={({ field }) => (
                <input type="hidden" value={field.value} />
              )}
            />
          </div>
          {errors.id_estado && (
            <p className="mt-2 text-sm text-red-600">
              Error interno: No se pudo asignar un estado inicial al ticket.
            </p>
          )}

          {/* Evidencias */}
          <div>
            <label className="block text-sm font-medium leading-6 text-gray-900">
              Evidencias (Opcional)
            </label>
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`mt-2 flex justify-center rounded-lg border border-dashed px-6 py-10 transition-colors ${
                isDragging
                  ? 'border-indigo-500 bg-indigo-50'
                  : 'border-gray-900/25'
              }`}
            >
              <div className="text-center">
                <svg
                  className="mx-auto h-12 w-12 text-gray-300"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M1.5 6a2.25 2.25 0 012.25-2.25h16.5A2.25 2.25 0 0122.5 6v12a2.25 2.25 0 01-2.25 2.25H3.75A2.25 2.25 0 011.5 18V6zM3 16.06V18c0 .414.336.75.75.75h16.5A.75.75 0 0021 18v-1.94l-2.69-2.689a1.5 1.5 0 00-2.12 0l-.88.879.97.97a.75.75 0 11-1.06 1.06l-5.16-5.159a1.5 1.5 0 00-2.12 0L3 16.061zm10.125-7.81a1.125 1.125 0 112.25 0 1.125 1.125 0 01-2.25 0z"
                    clipRule="evenodd"
                  />
                </svg>
                <div className="mt-4 flex text-sm leading-6 text-gray-600 justify-center">
                  <label
                    htmlFor="file-upload"
                    className="relative cursor-pointer rounded-md bg-white font-semibold text-emerald-700 focus-within:outline-none focus-within:ring-2 focus-within:ring-emerald-600 focus-within:ring-offset-2 hover:text-emerald-800"
                  >
                    <span>Sube archivos</span>
                    <input
                      id="file-upload"
                      name="file-upload"
                      type="file"
                      className="sr-only"
                      multiple
                      accept="image/*,video/*"
                      onChange={handleFilesChange}
                    />
                  </label>
                  <p className="pl-1">o arrastra y suelta</p>
                </div>
                <p className="text-xs leading-5 text-gray-600">
                  PNG, JPG, MP4 hasta 10MB · máximo {MAX_FILES} archivos
                </p>
              </div>
            </div>

            {/* Previsualización de los archivos seleccionados */}
            {archivos.length > 0 && (
              <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
                {archivos.map((file, idx) => (
                  <li key={`${file.name}-${idx}`} className="relative">
                    <div className="h-24 w-full overflow-hidden rounded-md border border-gray-200 bg-gray-50">
                      {file.type.startsWith('image/') ? (
                        <img
                          src={URL.createObjectURL(file)}
                          alt={file.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center px-1 text-center text-xs text-gray-500">
                          {file.name}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeArchivo(idx)}
                      className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-sm text-white shadow hover:bg-red-700"
                      aria-label={`Quitar ${file.name}`}
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {/* Error de evidencias (aparece debajo de las miniaturas) */}
            {evidenciaError && (
              <p className="mt-3 text-sm text-red-600">{evidenciaError}</p>
            )}
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-gray-900/10">
            <Button
              type="button"
              onClick={() => navigate(returnTo)}
              disabled={mutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              loading={mutation.isPending}
            >
              Crear Ticket
            </Button>
          </div>
        </form>
      </div>

      {/* Modal: Nueva ubicación (admin) */}
      {showUbicacionModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowUbicacionModal(false)}
        >
          <div
            className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold text-gray-900">Nueva ubicación</h3>
            <input
              type="text"
              autoFocus
              value={nuevaUbicacion}
              onChange={(e) => setNuevaUbicacion(e.target.value)}
              placeholder="Ej. Edificio B, Piso 2"
              className="mt-3 block w-full rounded-md border-0 py-2 px-3 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm"
            />
            {crearError && (
              <p className="mt-2 text-sm text-red-600">{crearError}</p>
            )}
            <div className="mt-5 flex justify-end gap-3">
              <Button
                type="button"
                onClick={() => setShowUbicacionModal(false)}
                disabled={creandoUbicacion}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={handleCrearUbicacion}
                loading={creandoUbicacion}
                disabled={!nuevaUbicacion.trim()}
              >
                Crear
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Nueva categoría (admin) */}
      {showCategoriaModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowCategoriaModal(false)}
        >
          <div
            className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold text-gray-900">Nueva categoría</h3>
            <input
              type="text"
              autoFocus
              value={nuevaCategoria}
              onChange={(e) => setNuevaCategoria(e.target.value)}
              placeholder="Ej. Cerrajería"
              className="mt-3 block w-full rounded-md border-0 py-2 px-3 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm"
            />
            {crearError && (
              <p className="mt-2 text-sm text-red-600">{crearError}</p>
            )}
            <div className="mt-5 flex justify-end gap-3">
              <Button
                type="button"
                onClick={() => setShowCategoriaModal(false)}
                disabled={creandoCategoria}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={handleCrearCategoria}
                loading={creandoCategoria}
                disabled={!nuevaCategoria.trim()}
              >
                Crear
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
