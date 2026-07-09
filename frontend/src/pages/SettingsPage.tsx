import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore';
import { useUpdateMe, useVerifyEmailChange } from '../hooks/useUsuarios';
import { authService } from '../services/authService';
import Icon from '../components/Icon';

export default function SettingsPage() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    nombre: '',
    apellido: '',
    email: '',
    telefono: '',
  });

  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordData, setPasswordData] = useState({ current: '', new: '', confirm: '' });
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  const changePasswordMutation = useMutation({
    mutationFn: () => authService.changePassword({
      contrasenaActual: passwordData.current,
      nuevaContrasena: passwordData.new,
    }),
    onSuccess: (data) => {
      setPasswordSuccess(data.message);
      setPasswordError('');
      setPasswordData({ current: '', new: '', confirm: '' });
    },
    onError: (err) => {
      const errorMessage =
        err instanceof Error && 'response' in err
          ? (err as { response?: { data?: { message?: string | string[] } } }).response?.data?.message || 'Error al cambiar la contraseña.'
          : 'Error al cambiar la contraseña.';
      setPasswordError(Array.isArray(errorMessage) ? errorMessage[0] : errorMessage);
      setPasswordSuccess('');
    },
  });

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordData.new !== passwordData.confirm) {
      setPasswordError('Las nuevas contraseñas no coinciden.');
      return;
    }
    if (passwordData.new.length < 6) {
      setPasswordError('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }
    changePasswordMutation.mutate();
  };

  const { mutateAsync: updateMe, isPending: isUpdating } = useUpdateMe();
  const { mutateAsync: verifyEmail, isPending: isVerifying } = useVerifyEmailChange();

  if (!user) {
    return null;
  }

  const roleLabel =
    user.role === 'SUPERADMIN'
      ? 'Super Administrador'
      : user.role === 'ADMIN'
      ? 'Administrador'
      : user.role === 'TECNICO'
      ? 'Técnico'
      : 'Usuario';

  const handleSave = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const payload: Record<string, string | null> = {};
      if (formData.nombre !== user.nombre) payload.nombre = formData.nombre;
      if (formData.apellido !== user.apellido) payload.apellido = formData.apellido;
      if (formData.telefono !== (user.telefono || '')) payload.telefono = formData.telefono || null;
      if (formData.email !== user.email) payload.email = formData.email;

      if (Object.keys(payload).length === 0) {
        setIsEditing(false);
        return;
      }

      const response = await updateMe(payload);
      
      if (response.requiresVerification) {
        setShowVerifyModal(true);
      } else {
        setIsEditing(false);
        setSuccessMsg('Perfil actualizado exitosamente.');
        setUser({ ...user, ...response.user });
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Error al actualizar el perfil.'
          : 'Error al actualizar el perfil.';
      setErrorMsg(errorMessage);
    }
  };

  const handleVerify = async () => {
    setErrorMsg('');
    try {
      const response = await verifyEmail(pin);
      setUser(response.user);
      
      setShowVerifyModal(false);
      setIsEditing(false);
      setPin('');
      setSuccessMsg('Correo verificado y perfil actualizado exitosamente.');
    } catch (err) {
      const errorMessage =
        err instanceof Error && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Código incorrecto o expirado.'
          : 'Código incorrecto o expirado.';
      setErrorMsg(errorMessage);
    }
  };

  const startEdit = () => {
    setFormData({
      nombre: user.nombre,
      apellido: user.apellido,
      email: user.email,
      telefono: user.telefono || '',
    });
    setIsEditing(true);
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setErrorMsg('');
    setSuccessMsg('');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Configuración de la Cuenta</h1>
          <p className="mt-1 text-sm text-stone-500">
            Consulta y edita tu información personal.
          </p>
        </div>
        {!isEditing && (
          <button
            onClick={startEdit}
            className="flex items-center gap-2 rounded bg-emerald-700 px-5 py-3 text-sm font-semibold uppercase tracking-wider text-white transition-colors hover:bg-emerald-800"
          >
            <Icon name="edit" className="h-4 w-4" />
            Editar Perfil
          </button>
        )}
      </div>

      {successMsg && (
        <div className="rounded-lg bg-green-50 p-4 text-sm text-green-700">
          {successMsg}
        </div>
      )}
      {errorMsg && !showVerifyModal && (
        <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
        <div className="border-b border-stone-200 bg-stone-50 px-6 py-4">
          <div className="flex items-center gap-4">
            <div>
              <h2 className="text-lg font-semibold text-stone-900">
                {user.nombre} {user.apellido}
              </h2>
              <span className="inline-block mt-1 rounded-full bg-stone-200 px-2.5 py-0.5 text-xs font-medium text-stone-700">
                {roleLabel}
              </span>
            </div>
          </div>
        </div>

        <div className="p-6">
          <dl className="grid grid-cols-1 gap-x-6 gap-y-6 sm:grid-cols-2">
            <div className="sm:col-span-1">
              <dt className="flex items-center gap-2 text-sm font-medium text-stone-500">
                <Icon name="user" className="h-4 w-4" />
                Nombre
              </dt>
              <dd className="mt-1">
                {isEditing ? (
                  <input
                    type="text"
                    value={formData.nombre}
                    onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                    className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                ) : (
                  <span className="text-sm text-stone-900">{user.nombre}</span>
                )}
              </dd>
            </div>

            <div className="sm:col-span-1">
              <dt className="flex items-center gap-2 text-sm font-medium text-stone-500">
                <Icon name="user" className="h-4 w-4" />
                Apellido
              </dt>
              <dd className="mt-1">
                {isEditing ? (
                  <input
                    type="text"
                    value={formData.apellido}
                    onChange={(e) => setFormData({ ...formData, apellido: e.target.value })}
                    className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                ) : (
                  <span className="text-sm text-stone-900">{user.apellido}</span>
                )}
              </dd>
            </div>

            <div className="sm:col-span-1">
              <dt className="flex items-center gap-2 text-sm font-medium text-stone-500">
                <Icon name="mail" className="h-4 w-4" />
                Correo Electrónico
              </dt>
              <dd className="mt-1">
                {isEditing ? (
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                ) : (
                  <span className="text-sm text-stone-900">{user.email}</span>
                )}
              </dd>
            </div>

            <div className="sm:col-span-1">
              <dt className="flex items-center gap-2 text-sm font-medium text-stone-500">
                <Icon name="phone" className="h-4 w-4" />
                Teléfono
              </dt>
              <dd className="mt-1">
                {isEditing ? (
                  <input
                    type="text"
                    value={formData.telefono}
                    onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                    className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                ) : (
                  <span className="text-sm text-stone-900">
                    {user.telefono || <span className="text-stone-400 italic">No registrado</span>}
                  </span>
                )}
              </dd>
            </div>

            <div className="sm:col-span-1">
              <dt className="flex items-center gap-2 text-sm font-medium text-stone-500">
                <Icon name="check" className="h-4 w-4" />
                Estado de la cuenta
              </dt>
              <dd className="mt-1">
                {user.activo ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-600/20">
                    <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                    Activa
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700 ring-1 ring-inset ring-red-600/20">
                    <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                    Inactiva
                  </span>
                )}
              </dd>
            </div>

            <div className="sm:col-span-1">
              <dt className="flex items-center gap-2 text-sm font-medium text-stone-500">
                <Icon name="dashboard" className="h-4 w-4" />
                Miembro desde
              </dt>
              <dd className="mt-1 text-sm text-stone-900">
                {new Date(user.fecha_registro).toLocaleDateString('es-CL', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </dd>
            </div>
          </dl>
        </div>

        {isEditing && (
          <div className="border-t border-stone-200 bg-stone-50 px-6 py-4 flex justify-end gap-3">
            <button
              onClick={cancelEdit}
              disabled={isUpdating}
              className="rounded-md px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-200"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              disabled={isUpdating}
              className="flex items-center gap-2 rounded bg-emerald-700 px-5 py-3 text-sm font-semibold uppercase tracking-wider text-white transition-colors hover:bg-emerald-800 disabled:opacity-50"
            >
              {isUpdating && <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
              Guardar Cambios
            </button>
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-stone-900">Seguridad</h2>
            <p className="mt-1 text-sm text-stone-500">Actualiza tu contraseña para mantener tu cuenta segura.</p>
          </div>
          {!isChangingPassword && (
            <button
              onClick={() => setIsChangingPassword(true)}
              className="flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50"
            >
              <Icon name="lock" className="h-4 w-4" />
              Cambiar contraseña
            </button>
          )}
        </div>
        
        {isChangingPassword && (
          <div className="p-6">
            {passwordSuccess && (
              <div className="mb-4 rounded-lg bg-green-50 p-4 text-sm text-green-700">
                {passwordSuccess}
              </div>
            )}
            {passwordError && (
              <div className="mb-4 rounded-lg bg-red-50 p-4 text-sm text-red-700">
                {passwordError}
              </div>
            )}
            <form onSubmit={handlePasswordSubmit} className="max-w-sm space-y-4">
              <div>
                <label className="block text-sm font-medium text-stone-700">Contraseña actual</label>
                <input
                  type="password"
                  required
                  value={passwordData.current}
                  onChange={(e) => setPasswordData({ ...passwordData, current: e.target.value })}
                  className="mt-1 block w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700">Nueva contraseña</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={passwordData.new}
                  onChange={(e) => setPasswordData({ ...passwordData, new: e.target.value })}
                  className="mt-1 block w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700">Confirmar nueva contraseña</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={passwordData.confirm}
                  onChange={(e) => setPasswordData({ ...passwordData, confirm: e.target.value })}
                  className="mt-1 block w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
              <div className="mt-4 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsChangingPassword(false);
                    setPasswordError('');
                    setPasswordSuccess('');
                    setPasswordData({ current: '', new: '', confirm: '' });
                  }}
                  className="rounded-md px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={changePasswordMutation.isPending}
                  className="flex items-center gap-2 rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-stone-800 disabled:opacity-50"
                >
                  {changePasswordMutation.isPending && <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
                  Actualizar contraseña
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Verification Modal */}
      {showVerifyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
            <h3 className="text-xl font-bold text-stone-900">Verificar nuevo correo</h3>
            <p className="mt-2 text-sm text-stone-500">
              Hemos enviado un código de 6 dígitos a <strong>{formData.email}</strong>. 
              Por favor ingrésalo para confirmar el cambio.
            </p>

            {errorMsg && (
              <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {errorMsg}
              </div>
            )}

            <div className="mt-6">
              <label className="block text-sm font-medium text-stone-700">Código de Verificación</label>
              <input
                type="text"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                className="mt-1 block w-full rounded-md border border-stone-300 px-3 py-2 text-center text-2xl tracking-widest focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowVerifyModal(false);
                  setIsEditing(false); // Cancel everything
                }}
                disabled={isVerifying}
                className="rounded-md px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100"
              >
                Cancelar
              </button>
              <button
                onClick={handleVerify}
                disabled={pin.length !== 6 || isVerifying}
                className="flex items-center gap-2 rounded bg-emerald-700 px-5 py-3 text-sm font-semibold uppercase tracking-wider text-white transition-colors hover:bg-emerald-800 disabled:opacity-50"
              >
                {isVerifying && <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
                Verificar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
