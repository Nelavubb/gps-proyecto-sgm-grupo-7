import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, type LoginFormValues } from '../schemas/login.schema';
import { useLogin, extractErrorMessage } from '../hooks/useLogin';
import Icon from '../components/Icon';
import Input from '../components/Input';
import Button from '../components/Button';

export default function LoginPage() {
  const [serverError, setServerError] = useState<string | null>(null);

  const loginMutation = useLogin();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: { email: '', password: '' },
  });

  function onSubmit(values: LoginFormValues) {
    setServerError(null);
    loginMutation.mutate(values, {
      onError: (err) => setServerError(extractErrorMessage(err)),
    });
  }

  return (
    <div className="flex min-h-screen">
      {/* Panel izquierdo */}
      <aside className="relative hidden flex-col justify-between bg-emerald-950 text-white md:flex md:w-1/2">
        {/* Imagen de fondo */}
        <img
          src="/login-bg.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
        />

        {/* Overlay verde semi-transparente */}
        <div className="absolute inset-0 bg-emerald-950/70" />
        <div className="absolute inset-0 bg-gradient-to-b from-emerald-950/50 via-emerald-950/30 to-emerald-950/60" />

        <div className="relative z-10 flex flex-1 flex-col justify-between p-12">
          <div className="flex items-center gap-3 text-emerald-300">
            <Icon name="factory" className="h-10 w-10" />
            <span className="text-3xl font-bold tracking-tight">SGM</span>
          </div>
          <h1 className="max-w-md text-4xl font-bold leading-tight">
            Sistema de Gestión de Mantenimiento Integral
          </h1>

          <div>
            <div className="mb-4 h-px bg-emerald-700/50" />
            <p className="text-xs text-emerald-100/70">
              Control operativo centralizado. Autorizado únicamente para personal
              registrado.
            </p>
          </div>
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
