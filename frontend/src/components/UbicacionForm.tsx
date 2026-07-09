import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ubicacionSchema,
  type UbicacionFormValues,
} from '../schemas/config.schema';
import type { Ubicacion } from '../services/ubicacionService';
import Input from './Input';
import Button from './Button';

interface UbicacionFormProps {
  initialData?: Ubicacion;
  onSubmit: (values: UbicacionFormValues) => void;
  onCancel: () => void;
  isPending: boolean;
  serverError?: string | null;
}

export default function UbicacionForm({
  initialData,
  onSubmit,
  onCancel,
  isPending,
  serverError,
}: UbicacionFormProps) {
  const isEdit = !!initialData;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<UbicacionFormValues>({
    resolver: zodResolver(ubicacionSchema),
    mode: 'onTouched',
    defaultValues: {
      nombre: initialData?.nombre ?? '',
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Input
        label="Nombre de la ubicación"
        placeholder="ej: Edificio Central"
        {...register('nombre')}
        error={errors.nombre?.message}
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
          {isEdit ? 'Guardar cambios' : 'Crear ubicación'}
        </Button>
      </div>
    </form>
  );
}
