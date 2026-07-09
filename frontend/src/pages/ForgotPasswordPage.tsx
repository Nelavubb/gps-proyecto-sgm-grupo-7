import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import Icon from '../components/Icon';
import Button from '../components/Button';
import Input from '../components/Input';
import { authService } from '../services/authService';
import type { ApiError } from '../types/auth';
import type { AxiosError } from 'axios';

const CODE_LENGTH = 6;

function extractErrorMessage(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'response' in err) {
    const axiosErr = err as AxiosError<ApiError>;
    const msg = axiosErr.response?.data?.message;
    if (Array.isArray(msg)) return msg[0];
    if (typeof msg === 'string') return msg;
  }
  return 'Ocurrió un error. Intente nuevamente.';
}

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState<string[]>(Array(CODE_LENGTH).fill(''));
  const [newPassword, setNewPassword] = useState('');
  
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const requestMutation = useMutation({
    mutationFn: () => authService.requestPasswordReset({ email }),
    onSuccess: (data) => {
      setSuccessMessage(data.message);
      setServerError(null);
      setStep('reset');
    },
    onError: (err) => {
      setServerError(extractErrorMessage(err));
      setSuccessMessage(null);
    },
  });

  const resetMutation = useMutation({
    mutationFn: () =>
      authService.resetPassword({
        email,
        codigo: code.join(''),
        nuevaContrasena: newPassword,
      }),
    onSuccess: (data) => {
      setSuccessMessage(data.message);
      setServerError(null);
      setTimeout(() => {
        navigate('/login');
      }, 3000);
    },
    onError: (err) => {
      setServerError(extractErrorMessage(err));
      setSuccessMessage(null);
    },
  });

  function handleRequestSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email) {
      setServerError('Ingresa tu correo electrónico.');
      return;
    }
    requestMutation.mutate();
  }

  function handleResetSubmit(e: React.FormEvent) {
    e.preventDefault();
    const fullCode = code.join('');
    if (fullCode.length !== CODE_LENGTH) {
      setServerError('Ingresa el código completo de 6 dígitos.');
      return;
    }
    if (newPassword.length < 6) {
      setServerError('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }
    resetMutation.mutate();
  }

  function handleDigitChange(index: number, value: string) {
    const digit = value.replace(/\D/g, '').slice(-1);
    const newCode = [...code];
    newCode[index] = digit;
    setCode(newCode);

    if (digit && index < CODE_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, CODE_LENGTH);
    if (!pasted) return;
    const newCode = [...code];
    for (let i = 0; i < pasted.length; i++) {
      newCode[i] = pasted[i];
    }
    setCode(newCode);
    const nextIndex = Math.min(pasted.length, CODE_LENGTH - 1);
    inputRefs.current[nextIndex]?.focus();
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
            Recupera tu acceso
          </h1>
          <p className="mt-4 max-w-sm text-emerald-300/80 text-sm leading-relaxed">
            Te enviaremos instrucciones a tu correo electrónico para que puedas establecer una nueva contraseña.
          </p>
        </div>
      </aside>

      <main className="flex w-full items-center justify-center bg-stone-100 p-6 md:w-1/2">
        <div className="w-full max-w-md rounded-md border border-stone-200 bg-white p-8 shadow-sm">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
              <Icon name="lock" className="h-8 w-8 text-emerald-700" />
            </div>
            <h2 className="text-xl font-bold text-stone-900">
              {step === 'request' ? 'Recuperar contraseña' : 'Nueva contraseña'}
            </h2>
            <p className="mt-2 text-sm text-stone-500">
              {step === 'request'
                ? 'Ingresa tu correo asociado a la cuenta'
                : 'Ingresa el código que enviamos a tu correo y tu nueva contraseña'}
            </p>
          </div>

          {step === 'request' ? (
            <form onSubmit={handleRequestSubmit} className="space-y-6">
              <Input
                label="Correo electrónico"
                iconName="mail"
                type="email"
                placeholder="ejemplo@correo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              {serverError && (
                <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-center text-sm text-red-600">
                  {serverError}
                </div>
              )}

              {successMessage && (
                <div className="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-center text-sm text-emerald-700">
                  {successMessage}
                </div>
              )}

              <Button
                type="submit"
                loading={requestMutation.isPending}
                className="w-full"
              >
                Enviar código
              </Button>
            </form>
          ) : (
            <form onSubmit={handleResetSubmit} className="space-y-6">
              <div>
                <p className="mb-3 text-center text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Código de recuperación
                </p>
                <div className="flex justify-center gap-2" onPaste={handlePaste}>
                  {code.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => {
                        inputRefs.current[index] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleDigitChange(index, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(index, e)}
                      className={`h-14 w-12 rounded-lg border-2 text-center text-2xl font-bold transition-all focus:outline-none ${
                        digit
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                          : 'border-stone-200 bg-white text-stone-900 focus:border-emerald-500'
                      }`}
                      autoFocus={index === 0}
                    />
                  ))}
                </div>
              </div>

              <Input
                label="Nueva contraseña"
                iconName="lock"
                type="password"
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={6}
              />

              {serverError && (
                <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-center text-sm text-red-600">
                  {serverError}
                </div>
              )}

              {successMessage && (
                <div className="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-center text-sm text-emerald-700">
                  {successMessage}
                </div>
              )}

              <Button
                type="submit"
                loading={resetMutation.isPending}
                className="w-full"
                disabled={resetMutation.isSuccess}
              >
                Restablecer contraseña
              </Button>
            </form>
          )}

          <p className="mt-6 text-center text-xs text-stone-400">
            <Link to="/login" className="font-semibold text-emerald-700">
              ← Volver al inicio de sesión
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
