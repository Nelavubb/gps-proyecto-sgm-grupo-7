import { useAuthStore } from '../store/authStore';

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">
          Bienvenido, {user?.nombre} {user?.apellido}
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Métricas del sistema y operaciones activas.
        </p>
      </div>

      <div className="rounded-md border border-stone-200 bg-white p-8 shadow-sm">
        <p className="text-sm text-stone-500">
          Los KPIs, tablas y gráficos del dashboard se implementarán en la
          siguiente iteración.
        </p>
      </div>
    </div>
  );
}
