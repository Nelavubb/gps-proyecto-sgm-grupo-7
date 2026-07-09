import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  createUserSchema,
  editUserSchema,
  type CreateUserFormValues,
  type EditUserFormValues,
} from '../schemas/user.schema';
import Input from './Input';
import Button from './Button';
import type { UsuarioListItem } from '../types/usuario';

/* ─── Role options respecting hierarchy ─────────────────── */
const ALL_ROLES = [
  { id: 4, nombre: 'SUPERADMIN' },
  { id: 3, nombre: 'ADMIN' },
  { id: 2, nombre: 'TECNICO' },
  { id: 1, nombre: 'USUARIO' },
];

const ROLE_LABELS: Record<string, string> = {
  SUPERADMIN: 'Super Admin',
  ADMIN: 'Administrador',
  TECNICO: 'Técnico',
  USUARIO: 'Usuario',
};

/* ─── Props ─────────────────────────────────────────────── */
interface UserFormProps {
  mode: 'create' | 'edit';
  currentUserRoleValue: number;
  allCategories: string[];
  initialData?: UsuarioListItem;
  onSubmit: (values: CreateUserFormValues | EditUserFormValues) => void;
  onCancel: () => void;
  isPending: boolean;
  serverError?: string | null;
}

export default function UserForm({
  mode,
  currentUserRoleValue,
  allCategories,
  initialData,
  onSubmit,
  onCancel,
  isPending,
  serverError,
}: UserFormProps) {
  const isCreate = mode === 'create';

  const form = useForm<CreateUserFormValues | EditUserFormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(isCreate ? createUserSchema : editUserSchema) as any,
    mode: 'onTouched',
    defaultValues: isCreate
      ? {
          nombre: '',
          apellido: '',
          email: '',
          password: '',
          telefono: '',
          id_rol: undefined as unknown as number,
          categorias: [],
        }
      : {
          nombre: initialData?.nombre ?? '',
          apellido: initialData?.apellido ?? '',
          email: initialData?.email ?? '',
          password: '',
          telefono: initialData?.telefono ?? '',
          id_rol: initialData?.rol.id_rol ?? undefined,
          categorias: initialData?.categorias.map((c) => c.nombre) ?? [],
          activo: initialData?.activo ?? true,
        },
  });

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors },
  } = form;

  // eslint-disable-next-line react-hooks/incompatible-library
  const selectedRol = watch('id_rol');
  const isTecnico = Number(selectedRol) === 2;

  /* Reset categorias when role changes away from TECNICO */
  useEffect(() => {
    if (!isTecnico) {
      form.setValue('categorias', []);
    }
  }, [isTecnico, form]);

  /* Available roles (strictly less than current user) */
  const availableRoles = ALL_ROLES.filter(
    (r) => r.id < currentUserRoleValue,
  );

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Nombre"
          iconName="user"
          placeholder="Nombre"
          {...register('nombre')}
          error={errors.nombre?.message}
        />
        <Input
          label="Apellido"
          iconName="user"
          placeholder="Apellido"
          {...register('apellido')}
          error={errors.apellido?.message}
        />
      </div>

      <Input
        label="Correo electrónico"
        iconName="mail"
        type="email"
        placeholder="usuario@sgm.corp"
        {...register('email')}
        error={errors.email?.message}
      />

      <Input
        label={isCreate ? 'Contraseña' : 'Nueva contraseña (vacío = no cambiar)'}
        iconName="lock"
        type="password"
        placeholder="••••••••"
        {...register('password')}
        error={errors.password?.message}
      />

      <Input
        label="Teléfono (opcional)"
        iconName="phone"
        type="tel"
        placeholder="+56 9 1234 5678"
        {...register('telefono')}
        error={errors.telefono?.message}
      />

      {/* Rol */}
      <div>
        <label
          htmlFor="user-rol"
          className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-600"
        >
          Rol
        </label>
        <select
          id="user-rol"
          {...register('id_rol')}
          className="w-full rounded border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
        >
          <option value="">Seleccionar rol</option>
          {availableRoles.map((r) => (
            <option key={r.id} value={r.id}>
              {ROLE_LABELS[r.nombre]}
            </option>
          ))}
        </select>
        {errors.id_rol && (
          <p className="mt-1 text-xs text-red-600">{errors.id_rol.message}</p>
        )}
      </div>

      {/* Categorías (only for TECNICO) */}
      {isTecnico && (
        <Controller
          name="categorias"
          control={control}
          render={({ field }) => (
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-600">
                Especialidades
              </label>
              <div className="grid grid-cols-1 gap-2 rounded border border-stone-300 bg-white p-3 sm:grid-cols-2">
                {allCategories.map((cat) => {
                  const checked = (field.value ?? []).includes(cat);
                  return (
                    <label
                      key={cat}
                      className="flex cursor-pointer items-center gap-2 text-sm text-stone-700"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          const current = field.value ?? [];
                          field.onChange(
                            checked
                              ? current.filter((c) => c !== cat)
                              : [...current, cat],
                          );
                        }}
                        className="h-4 w-4 rounded border-stone-300 text-emerald-600 focus:ring-emerald-500"
                      />
                      {cat}
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        />
      )}

      {/* Activo (edit only) */}
      {!isCreate && (
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-600">
            Estado
          </label>
          <label className="flex cursor-pointer items-center gap-3">
            <Controller
              name="activo"
              control={control}
              render={({ field }) => (
                <button
                  type="button"
                  role="switch"
                  aria-checked={field.value}
                  onClick={() => field.onChange(!field.value)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    field.value ? 'bg-emerald-600' : 'bg-stone-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                      field.value ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              )}
            />
            <span className="text-sm text-stone-700">Usuario activo</span>
          </label>
        </div>
      )}

      {/* Server error */}
      {serverError && (
        <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          {serverError}
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-col-reverse gap-2 border-t border-stone-200 pt-4 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="rounded px-4 py-2.5 text-sm font-semibold text-stone-600 transition-colors hover:bg-stone-100 sm:py-2"
        >
          Cancelar
        </button>
        <Button type="submit" loading={isPending} loadingLabel={isCreate ? 'Creando...' : 'Guardando...'}>
          {isCreate ? 'Crear usuario' : 'Guardar cambios'}
        </Button>
      </div>
    </form>
  );
}
