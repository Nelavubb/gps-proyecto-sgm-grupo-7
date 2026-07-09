import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, type LoginFormValues } from '../schemas/login.schema';
import { useLogin, extractErrorMessage } from '../hooks/useLogin';
import Icon from '../components/Icon';
import Input from '../components/Input';
import Button from '../components/Button';
import ProfileCard from '../components/ProfileCard';

const PROFILES = [
  { key: 'USUARIO', icon: 'user' as const, title: 'Usuario Final', subtitle: 'Reporta fallas', email: 'usuario@sgm.corp' },
  { key: 'TECNICO', icon: 'wrench' as const, title: 'Personal Técnico', subtitle: 'Recibe tareas', email: 'tecnico@sgm.corp' },
  { key: 'ADMIN', icon: 'shield' as const, title: 'Administrador', subtitle: 'Gestiona flujos', email: 'admin@sgm.corp' },
  { key: 'SUPERADMIN', icon: 'shield' as const, title: 'Super Admin', subtitle: 'Control total', email: 'superadmin@sgm.corp' },
];

const DEMO_PASSWORD = 'Demo1234!Demo';

export default function LoginPage() {
  const [selectedProfile, setSelectedProfile] = useState('TECNICO');
  const [serverError, setServerError] = useState<string | null>(null);

  const loginMutation = useLogin();

  const {
    register,
    handleSubmit,
    setValue,
    clearErrors,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: { email: PROFILES[1].email, password: DEMO_PASSWORD },
  });

  function fillProfile(key: string, email: string) {
    setSelectedProfile(key);
    setValue('email', email, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: false,
    });
    setValue('password', DEMO_PASSWORD, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: false,
    });
    clearErrors(['email', 'password']);
    setServerError(null);
  }

  function onSubmit(values: LoginFormValues) {
    setServerError(null);
    loginMutation.mutate(values, {
      onError: (err) => setServerError(extractErrorMessage(err)),
    });
  }

  return (
    <div className="flex min-h-screen">
      {/* Panel izquierdo */}
      <aside className="relative hidden flex-col justify-between bg-emerald-950 p-12 text-white md:flex md:w-1/2">
        <div className="absolute inset-0 bg-gradient-to-b from-emerald-950/80 via-emerald-950/60 to-emerald-950/90" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_#10b981,_transparent_60%)] opacity-30" />

        <div className="relative z-10">
          <div className="flex items-center gap-3 text-emerald-300">
            <Icon name="factory" className="h-10 w-10" />
            <span className="text-3xl font-bold tracking-tight">SGM</span>
          </div>
          <h1 className="mt-16 max-w-md text-4xl font-bold leading-tight">
            Sistema de Gestión de Mantenimiento Integral
          </h1>
        </div>

        <div className="relative z-10">
          <div className="mb-4 h-px bg-emerald-700/50" />
          <p className="text-xs text-emerald-100/70">
            Control operativo centralizado. Autorizado únicamente para personal
            registrado.
          </p>
        </div>
      </aside>

      {/* Panel derecho */}
      <main className="flex w-full items-center justify-center bg-stone-100 p-6 md:w-1/2">
        <div className="w-full max-w-md rounded-md border border-stone-200 bg-white p-8 shadow-sm">
          <h2 className="text-xl font-bold text-stone-900">Iniciar Sesión</h2>
          <p className="mt-1 text-sm text-stone-500">
            Ingrese sus credenciales de acceso institucional.
          </p>

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="mt-6 space-y-4"
          >
            <Input
              label="Correo electrónico"
              iconName="mail"
              type="email"
              autoComplete="email"
              placeholder="usuario@sgm.corp"
              {...register('email')}
              error={errors.email?.message}
            />
            <div>
              <Input
                label="Contraseña"
                iconName="lock"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                {...register('password')}
                error={errors.password?.message}
              />
              <div className="mt-2 flex justify-end">
                <Link to="/forgot-password" className="text-xs font-semibold text-emerald-700 transition-colors hover:text-emerald-800">
                  ¿Olvidaste tu contraseña?
                </Link>
              </div>
            </div>

            {serverError && (
              <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                {serverError}
              </div>
            )}

            <Button type="submit" loading={loginMutation.isPending} className="w-full">
              <span className="flex items-center justify-center gap-2">
                Ingresar <Icon name="arrow-right" className="h-4 w-4" />
              </span>
            </Button>
          </form>

          <div className="my-6 h-px bg-stone-200" />

          <p className="text-center text-xs font-semibold uppercase tracking-wider text-stone-500">
            Simular perfil de acceso
          </p>

          <div className="mt-4 space-y-2">
            {PROFILES.map((p) => (
              <ProfileCard
                key={p.key}
                iconName={p.icon}
                title={p.title}
                subtitle={p.subtitle}
                selected={selectedProfile === p.key}
                onClick={() => fillProfile(p.key, p.email)}
              />
            ))}
          </div>

          <p className="mt-6 text-center text-xs text-stone-400">
            ¿No tiene cuenta?{' '}
            <Link to="/register" className="font-semibold text-emerald-700">
              Crear usuario
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
