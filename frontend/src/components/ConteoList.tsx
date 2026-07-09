import type { ConteoItem } from '../hooks/useTicketsAgrupados';

interface Props {
  title: string;
  data: ConteoItem[];
  loading?: boolean;
  error?: boolean;
}

/**
 * Lista de conteos (nombre + cantidad) con una barra proporcional al máximo.
 * Se usa para "Tickets por categoría" y "Tickets por ubicación".
 */
export default function ConteoList({
  title,
  data,
  loading = false,
  error = false,
}: Props) {
  const max = data.reduce((m, d) => Math.max(m, d.count), 0);

  return (
    <div className="rounded-md border border-stone-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-stone-500">{title}</p>

      {loading ? (
        <p className="mt-6 text-sm text-stone-400">Cargando…</p>
      ) : error ? (
        <p className="mt-6 text-sm text-red-500">
          No se pudo cargar la información.
        </p>
      ) : data.length === 0 ? (
        <p className="mt-6 text-sm text-stone-400">Sin datos para mostrar.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {data.map((row) => (
            <li key={row.nombre}>
              <div className="flex items-center justify-between text-sm">
                <span className="capitalize text-stone-700">{row.nombre}</span>
                <span className="font-semibold text-stone-900">{row.count}</span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: max > 0 ? `${(row.count / max) * 100}%` : '0%' }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
