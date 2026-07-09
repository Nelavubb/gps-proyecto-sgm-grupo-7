import { useMemo } from 'react';
import type { EstadoCount } from '../hooks/useTicketsPorEstado';

/**
 * Color por estado (hex para el SVG). Se normaliza el nombre a MAYÚSCULAS
 * sin espacios para que "En proceso" / "EnProceso" caigan en la misma clave.
 * Coincide con la paleta de badges de la página de tickets.
 */
const ESTADO_COLOR: Record<string, string> = {
  PENDIENTE: '#f59e0b', // amber-500
  ASIGNADO: '#3b82f6', // blue-500
  ENPROCESO: '#10b981', // emerald-500
  POR_VALIDAR: '#a855f7', // purple-500
  FINALIZADO: '#a8a29e', // stone-400
};
const FALLBACK_COLOR = '#d6d3d1'; // stone-300

function colorFor(estado: string): string {
  const key = estado.toUpperCase().replace(/\s+/g, '');
  return ESTADO_COLOR[key] ?? FALLBACK_COLOR;
}

const formatEstado = (estado: string) => {
  if (estado === 'EnProceso') return 'En Proceso';
  if (estado === 'Por_Validar') return 'Por Validar';
  return estado;
};

interface Props {
  data: EstadoCount[];
  loading?: boolean;
  error?: boolean;
}

const RADIUS = 60;
const STROKE = 24;
const SIZE = 160; // viewBox
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function TicketsEstadoChart({
  data,
  loading = false,
  error = false,
}: Props) {
  const total = useMemo(
    () => data.reduce((acc, d) => acc + d.count, 0),
    [data],
  );

  // Segmentos con su fracción acumulada para posicionar cada arco.
  // El offset de cada uno es la suma de las fracciones anteriores.
  const segments = useMemo(() => {
    const fraccion = (count: number) => (total > 0 ? count / total : 0);
    return data.map((d, i) => ({
      ...d,
      fraction: fraccion(d.count),
      offset: data
        .slice(0, i)
        .reduce((acc, prev) => acc + fraccion(prev.count), 0),
      color: colorFor(d.estado),
    }));
  }, [data, total]);

  return (
    <div className="rounded-md border border-stone-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-stone-500">Tickets por estado</p>
      </div>

      {loading ? (
        <p className="mt-6 text-sm text-stone-400">Cargando…</p>
      ) : error ? (
        <p className="mt-6 text-sm text-red-500">
          No se pudo cargar la información.
        </p>
      ) : total === 0 ? (
        <p className="mt-6 text-sm text-stone-400">
          Aún no hay tickets para mostrar.
        </p>
      ) : (
        <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-around">
          {/* Donut */}
          <div className="relative shrink-0">
            <svg
              width={SIZE}
              height={SIZE}
              viewBox={`0 0 ${SIZE} ${SIZE}`}
              className="-rotate-90"
            >
              {/* Pista de fondo */}
              <circle
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                fill="none"
                stroke="#f5f5f4"
                strokeWidth={STROKE}
              />
              {segments.map((s) => (
                <circle
                  key={s.estado}
                  cx={SIZE / 2}
                  cy={SIZE / 2}
                  r={RADIUS}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={STROKE}
                  strokeDasharray={`${s.fraction * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
                  strokeDashoffset={-s.offset * CIRCUMFERENCE}
                />
              ))}
            </svg>
            {/* Total al centro */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold text-stone-900">{total}</span>
              <span className="text-xs text-stone-400">tickets</span>
            </div>
          </div>

          {/* Leyenda */}
          <ul className="space-y-2">
            {segments.map((s) => (
              <li key={s.estado} className="flex items-center gap-2 text-sm">
                <span
                  className="h-3 w-3 shrink-0 rounded-sm"
                  style={{ backgroundColor: s.color }}
                />
                <span className="text-stone-600">{formatEstado(s.estado)}</span>
                <span className="font-semibold text-stone-900">{s.count}</span>
                <span className="text-xs text-stone-400">
                  ({Math.round(s.fraction * 100)}%)
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
