import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useNavigate, useLocation } from 'react-router-dom';
import { createTicketSchema } from '../schemas/ticket.schema';
import type { CreateTicketFormValues } from '../schemas/ticket.schema';
import { ticketService } from '../services/ticketService';
import Input from '../components/Input';
import Button from '../components/Button';
import { useState, useEffect } from 'react';

export default function CreateTicketPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = location.state?.from || '/dashboard';
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Fetch Categorías
  const { data: categorias, isLoading: isLoadingCats } = useQuery({
    queryKey: ['categorias'],
    queryFn: ticketService.getCategorias,
  });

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
    formState: { errors },
  } = useForm<CreateTicketFormValues>({
    resolver: zodResolver(createTicketSchema),
    defaultValues: {
      titulo: '',
      descripcion: '',
      ubicacion_texto: '',
      ids_categorias: [],
    },
  });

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
    mutationFn: ticketService.createTicket,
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

  const isPageLoading = isLoadingCats || isLoadingPrios || isLoadingEstados;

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
          <Input
            label="Ubicación (Referencia)"
            type="text"
            id="ubicacion_texto"
            iconName="factory"
            placeholder="Ej. Edificio A, Piso 1, Baño de mujeres"
            error={errors.ubicacion_texto?.message}
            {...register('ubicacion_texto')}
          />

          {/* Categoría (Dropdown opcional) */}
          <div>
            <label
              htmlFor="id_categoria"
              className="block text-sm font-medium leading-6 text-gray-900"
            >
              Categoría
            </label>
            <div className="mt-2">
              <Controller
                name="ids_categorias"
                control={control}
                render={({ field }) => (
                  <select
                    id="id_categoria"
                    className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6 px-3 bg-white h-[38px]"
                    value={field.value[0] || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      field.onChange(val ? [Number(val)] : []);
                    }}
                  >
                    <option value="">Seleccione una categoría (opcional)...</option>
                    {categorias?.map((cat) => (
                      <option key={cat.id_categoria} value={cat.id_categoria}>
                        {cat.nombre_categoria}
                      </option>
                    ))}
                  </select>
                )}
              />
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

          {/* Evidencias (Solo UI por ahora) */}
          <div>
            <label className="block text-sm font-medium leading-6 text-gray-900">
              Evidencias (Opcional)
            </label>
            <div className="mt-2 flex justify-center rounded-lg border border-dashed border-gray-900/25 px-6 py-10">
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
                    className="relative cursor-pointer rounded-md bg-white font-semibold text-indigo-600 focus-within:outline-none focus-within:ring-2 focus-within:ring-indigo-600 focus-within:ring-offset-2 hover:text-indigo-500"
                  >
                    <span>Sube un archivo</span>
                    <input
                      id="file-upload"
                      name="file-upload"
                      type="file"
                      className="sr-only"
                      multiple
                      accept="image/*,video/*"
                    />
                  </label>
                  <p className="pl-1">o arrastra y suelta</p>
                </div>
                <p className="text-xs leading-5 text-gray-600">
                  PNG, JPG, MP4 hasta 10MB (Próximamente)
                </p>
              </div>
            </div>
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
    </div>
  );
}
