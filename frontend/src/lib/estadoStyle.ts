// Estilos por estado de ticket, compartidos por el listado y el detalle para
// que los colores del badge no se desincronicen. La clave es nombre_estado en
// MAYÚSCULAS (ej. "EnProceso" -> "ENPROCESO", "Por_Validar" -> "POR_VALIDAR").
export interface EstadoStyle {
  label: string;
  badge: string;
  dot: string;
}

const ESTADO_STYLE: Record<string, EstadoStyle> = {
  PENDIENTE: {
    label: 'Pendiente',
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
  },
  ASIGNADO: {
    label: 'Asignado',
    badge: 'bg-blue-100 text-blue-800 border-blue-200',
    dot: 'bg-blue-500',
  },
  ENPROCESO: {
    label: 'En Proceso',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    dot: 'bg-emerald-500',
  },
  POR_VALIDAR: {
    label: 'Por Validar',
    badge: 'bg-purple-100 text-purple-800 border-purple-200',
    dot: 'bg-purple-500',
  },
  FINALIZADO: {
    label: 'Finalizado',
    badge: 'bg-stone-100 text-stone-600 border-stone-200',
    dot: 'bg-stone-400',
  },
};

export const FALLBACK_BADGE = 'bg-stone-100 text-stone-700 border-stone-200';

// Devuelve el estilo del estado con un fallback neutro si el nombre no está mapeado.
export function getEstadoStyle(nombreEstado: string): EstadoStyle {
  return (
    ESTADO_STYLE[nombreEstado.toUpperCase()] ?? {
      label: nombreEstado,
      badge: FALLBACK_BADGE,
      dot: 'bg-stone-400',
    }
  );
}
