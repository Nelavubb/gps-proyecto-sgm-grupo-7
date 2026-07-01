import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Icon from '../components/Icon';
import Input from '../components/Input';
import Button from '../components/Button';
import ProfileCard from '../components/ProfileCard';
import {
  registerSchema,
  type RegisterFormValues,
} from '../schemas/register.schema';
import {
  extractRegisterErrorMessage,
  useRegister,
} from '../hooks/useRegister';

const ROLES = [
  {
    key: 'USUARIO' as const,
    icon: 'user' as const,
    title: 'Usuario final',
    subtitle: 'Reporta fallas y consulta estado',
  },
  {
    key: 'TECNICO' as const,
    icon: 'wrench' as const,
    title: 'Personal técnico',
    subtitle: 'Recibe y actualiza tareas',
  },
  {
    key: 'ADMIN' as const,
    icon: 'shield' as const,
    title: 'Administrador',
    subtitle: 'Gestiona y supervisa',
  },
  {
    key: 'SUPERADMIN' as const,
    icon: 'chart' as const,
    title: 'Superadministrador',
    subtitle: 'Gobierno total del sistema',
  },
];

const DEFAULT_PASSWORD = 'ClaveSegura123!';

export default function RegisterPage() {
  const [selectedRole, setSelectedRole] = useState<RegisterFormValues['role']>(
    'USUARIO',
  );
  const [serverError, setServerError] = useState<string | null>(null);

  const registerMutation = useRegister();

  const {
    register,
    handleSubmit,
    setValue,
    clearErrors,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    mode: 'onTouched',
    defaultValues: {
      nombre: '',
      apellido: '',
      email: '',
      telefono: '',
      password: DEFAULT_PASSWORD,
      role: 'USUARIO',
    },
  });

  function fillRole(role: RegisterFormValues['role']) {
    setSelectedRole(role);
    setValue('role', role, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: false,
    });
    clearErrors('role');
  }

  function onSubmit(values: RegisterFormValues) {
    setServerError(null);

    registerMutation.mutate(
      {
        ...values,
        telefono: values.telefono?.trim() ? values.telefono.trim() : undefined,
      },
      {
        onError: (err) => setServerError(extractRegisterErrorMessage(err)),
      },
    );
  }

  return (
    <div className="flex min-h-screen">
      <aside className="relative hidden flex-col justify-between bg-emerald-950 p-12 text-white md:flex md:w-1/2">
        <div className="absolute inset-0 bg-gradient-to-b from-emerald-950/80 via-emerald-950/60 to-emerald-950/90" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_#10b981,_transparent_60%)] opacity-30" />

        <div className="relative z-10">
          <div className="flex items-center gap-3 text-emerald-300">
            <Icon name="factory" className="h-10 w-10" />
            <span className="text-3xl font-bold tracking-tight">SGM</span>
          </div>
          <h1 className="mt-16 max-w-md text-4xl font-bold leading-tight">
            Registro de usuario para el Sistema de Gestión de Mantenimiento
          </h1>
        </div>
      </aside>

      <main className="flex w-full items-center justify-center bg-stone-100 p-6 md:w-1/2">
        <div className="w-full max-w-xl rounded-md border border-stone-200 bg-white p-8 shadow-sm">
          <h2 className="text-xl font-bold text-stone-900">Crear usuario</h2>
          <p className="mt-1 text-sm text-stone-500">
            Completa el formulario para registrar una nueva cuenta.
          </p>

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="mt-6 space-y-4"
          >
            <div className="grid gap-4 md:grid-cols-2">
              <Input
                label="Nombre"
                iconName="user"
                type="text"
                autoComplete="given-name"
                placeholder="Juan"
                {...register('nombre')}
                error={errors.nombre?.message}
              />
              <Input
                label="Apellido"
                iconName="user"
                type="text"
                autoComplete="family-name"
                placeholder="Pérez"
                {...register('apellido')}
                error={errors.apellido?.message}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Input
                label="Correo electrónico"
                iconName="mail"
                type="email"
                autoComplete="email"
                placeholder="nuevo.usuario@correo.com"
                {...register('email')}
                error={errors.email?.message}
              />
              <Input
                label="Teléfono"
                iconName="phone"
                type="tel"
                autoComplete="tel"
                placeholder="3001234567"
                {...register('telefono')}
                error={errors.telefono?.message}
              />
            </div>

            <Input
              label="Contraseña"
              iconName="lock"
              type="password"
              autoComplete="new-password"
              placeholder="ClaveSegura123!"
              {...register('password')}
              error={errors.password?.message}
            />

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
                Rol
              </p>
              <div className="space-y-2">
                {ROLES.map((role) => (
                  <ProfileCard
                    key={role.key}
                    iconName={role.icon}
                    title={role.title}
                    subtitle={role.subtitle}
                    selected={selectedRole === role.key}
                    onClick={() => fillRole(role.key)}
                  />
                ))}
              </div>
              {errors.role && (
                <p className="mt-1 text-xs text-red-600">{errors.role.message}</p>
              )}
            </div>

            {serverError && (
              <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                {serverError}
              </div>
            )}

            <Button
              type="submit"
              loading={registerMutation.isPending}
              loadingLabel="Registrando..."
              className="w-full"
            >
              <span className="flex items-center justify-center gap-2">
                Crear usuario <Icon name="arrow-right" className="h-4 w-4" />
              </span>
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-stone-400">
            ¿Ya tiene cuenta?{' '}
            <Link to="/login" className="font-semibold text-emerald-700">
              Volver al login
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}