import { useEffect, useRef, useState } from 'react';
import type { FechaCount } from '../hooks/useTicketsPorFecha';

interface Props {
  data: FechaCount[];
  loading?: boolean;
  error?: boolean;
}

// Altura FIJA del gráfico (px). El ancho se mide del contenedor, así el gráfico
// queda ancho pero bajo (no crece de alto en pantallas grandes) y sin distorsión.
const H = 170;
const PAD_LEFT = 28; // etiquetas del eje Y
const PAD_RIGHT = 14;
const PAD_TOP = 16;
const PAD_BOTTOM = 24; // fechas del eje X

// Genera valores "lindos" para el eje Y (0, paso, 2·paso, …, tope).
function generarTicks(max: number): number[] {
  const top = Math.max(1, max);
  const paso = top <= 5 ? 1 : Math.ceil(top / 4);
  const tope = Math.ceil(top / paso) * paso;
  const ticks: number[] = [];
  for (let v = 0; v <= tope; v += paso) ticks.push(v);
  return ticks;
}

// Convierte los puntos en un path SVG suave (spline de Catmull-Rom → béziers).
function pathSuave(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x},${pts[0].y}`;
  let d = `M ${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${p2.x},${p2.y}`;
  }
  return d;
}

/**
 * Gráfico de línea suave (spline) con puntos, eje Y con grilla y eje X con
 * fechas. Hand-rolled con SVG, de alto fijo y ancho responsivo.
 */
export default function TicketsPorFechaChart({
  data,
  loading = false,
  error = false,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(360);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) setWidth(e.contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const max = data.reduce((m, d) => Math.max(m, d.count), 0);
  const total = data.reduce((s, d) => s + d.count, 0);
  const n = data.length;

  const ticks = generarTicks(max);
  const yTop = ticks[ticks.length - 1] || 1;

  const plotW = Math.max(0, width - PAD_LEFT - PAD_RIGHT);
  const plotH = H - PAD_TOP - PAD_BOTTOM;
  const x = (i: number) =>
    n <= 1 ? PAD_LEFT + plotW / 2 : PAD_LEFT + (plotW * i) / (n - 1);
  const y = (count: number) => PAD_TOP + plotH - (count / yTop) * plotH;

  const puntos = data.map((d, i) => ({ x: x(i), y: y(d.count) }));

  return (
    <div className="rounded-md border border-stone-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-stone-500">Tickets por fecha</p>

      <div ref={containerRef} className="mt-4 w-full">
        {loading ? (
          <p className="text-sm text-stone-400">Cargando…</p>
        ) : error ? (
          <p className="text-sm text-red-500">
            No se pudo cargar la información.
          </p>
        ) : total === 0 ? (
          <p className="text-sm text-stone-400">
            Aún no hay tickets en el período.
          </p>
        ) : (
          <svg width={width} height={H} className="block">
            {/* Grilla + etiquetas del eje Y */}
            {ticks.map((v) => (
              <g key={`t-${v}`}>
                <line
                  x1={PAD_LEFT}
                  y1={y(v)}
                  x2={width - PAD_RIGHT}
                  y2={y(v)}
                  stroke="#f5f5f4"
                  strokeWidth={1}
                />
                <text
                  x={PAD_LEFT - 6}
                  y={y(v) + 3}
                  textAnchor="end"
                  fontSize={10}
                  fill="#a8a29e"
                >
                  {v}
                </text>
              </g>
            ))}

            {/* Línea suave */}
            <path
              d={pathSuave(puntos)}
              fill="none"
              stroke="#10b981"
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {/* Puntos + fechas del eje X */}
            {data.map((d, i) => (
              <g key={d.fecha}>
                <circle
                  cx={x(i)}
                  cy={y(d.count)}
                  r={4}
                  fill="#10b981"
                  stroke="#fff"
                  strokeWidth={2}
                >
                  <title>{`${d.label}: ${d.count} ticket(s)`}</title>
                </circle>
                <text
                  x={x(i)}
                  y={H - 6}
                  textAnchor="middle"
                  fontSize={10}
                  fill="#a8a29e"
                >
                  {d.label}
                </text>
              </g>
            ))}
          </svg>
        )}
      </div>
    </div>
  );
}
