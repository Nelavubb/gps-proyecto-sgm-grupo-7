import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  prioridadSchema,
  type PrioridadFormValues,
} from '../schemas/config.schema';
import type { PrioridadTicket } from '../types/ticket';
import Input from './Input';
import Button from './Button';

interface PrioridadFormProps {
  initialData?: PrioridadTicket;
  onSubmit: (values: PrioridadFormValues) => void;
  onCancel: () => void;
  isPending: boolean;
  serverError?: string | null;
}

export default function PrioridadForm({
  initialData,
  onSubmit,
  onCancel,
  isPending,
  serverError,
}: PrioridadFormProps) {
  const isEdit = !!initialData;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PrioridadFormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(prioridadSchema) as any,
    mode: 'onTouched',
    defaultValues: {
      nombre_prioridad: initialData?.nombre_prioridad ?? '',
      tiempo_sla_horas: initialData?.tiempo_sla_horas ?? 0,
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Input
        label="Nombre de la prioridad"
        placeholder="ej: Alta"
        {...register('nombre_prioridad')}
        error={errors.nombre_prioridad?.message}
      />

      <Input
        label="Tiempo SLA (horas)"
        type="number"
        placeholder="ej: 24"
        {...register('tiempo_sla_horas')}
        error={errors.tiempo_sla_horas?.message}
      />

      {serverError && (
        <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          {serverError}
        </div>
      )}

      <div className="flex flex-col-reverse gap-2 border-t border-stone-200 pt-4 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="rounded px-4 py-2.5 text-sm font-semibold text-stone-600 transition-colors hover:bg-stone-100 sm:py-2"
        >
          Cancelar
        </button>
        <Button
          type="submit"
          loading={isPending}
          loadingLabel={isEdit ? 'Guardando...' : 'Creando...'}
        >
          {isEdit ? 'Guardar cambios' : 'Crear prioridad'}
        </Button>
      </div>
    </form>
  );
}
