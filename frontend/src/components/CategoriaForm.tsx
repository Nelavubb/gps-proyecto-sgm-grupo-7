import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  categoriaSchema,
  type CategoriaFormValues,
} from '../schemas/config.schema';
import type { Categoria } from '../services/categoriaService';
import Input from './Input';
import Button from './Button';

interface CategoriaFormProps {
  initialData?: Categoria;
  onSubmit: (values: CategoriaFormValues) => void;
  onCancel: () => void;
  isPending: boolean;
  serverError?: string | null;
}

export default function CategoriaForm({
  initialData,
  onSubmit,
  onCancel,
  isPending,
  serverError,
}: CategoriaFormProps) {
  const isEdit = !!initialData;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CategoriaFormValues>({
    resolver: zodResolver(categoriaSchema),
    mode: 'onTouched',
    defaultValues: {
      nombre_categoria: initialData?.nombre_categoria ?? '',
      descripcion: initialData?.descripcion ?? '',
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Input
        label="Nombre de la categoría"
        placeholder="ej: eléctrica"
        {...register('nombre_categoria')}
        error={errors.nombre_categoria?.message}
      />

      <div>
        <label
          htmlFor="cat-descripcion"
          className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-600"
        >
          Descripción (opcional)
        </label>
        <textarea
          id="cat-descripcion"
          rows={3}
          placeholder="Describe el tipo de fallas o mantenimiento..."
          {...register('descripcion')}
          className="w-full rounded border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
        />
        {errors.descripcion && (
          <p className="mt-1 text-xs text-red-600">
            {errors.descripcion.message}
          </p>
        )}
      </div>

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
          {isEdit ? 'Guardar cambios' : 'Crear categoría'}
        </Button>
      </div>
    </form>
  );
}
