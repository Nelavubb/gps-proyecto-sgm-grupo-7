import { useQuery } from '@tanstack/react-query';
import { ticketService } from '../services/ticketService';

// Ambos hooks reutilizan la misma query ['tickets'] (compartida con el resto del
// dashboard), así que no pegan de más al backend. Respetan el filtrado por rol.

/**
 * % de cumplimiento de SLA: de los tickets finalizados (con fecha de cierre y de
 * vencimiento), qué porcentaje cerró EN PLAZO (fecha_cierre <= fecha_vencimiento_sla).
 * Devuelve null si todavía no hay finalizados con esos datos.
 */
export function useSlaCumplimiento() {
  return useQuery({
    queryKey: ['tickets'],
    queryFn: () => ticketService.getTickets(),
    select: (tickets): number | null => {
      const finalizados = tickets.filter(
        (t) =>
          t.estado.es_estado_final &&
          t.fecha_cierre &&
          t.fecha_vencimiento_sla,
      );
      if (finalizados.length === 0) return null;
      const enPlazo = finalizados.filter(
        (t) =>
          new Date(t.fecha_cierre as string) <=
          new Date(t.fecha_vencimiento_sla as string),
      ).length;
      return Math.round((enPlazo / finalizados.length) * 100);
    },
  });
}

/**
 * Tickets "por vencer": activos (no finalizados) cuyo SLA vence dentro de las
 * próximas `horas` (default 24) o ya venció. Útil para que el técnico priorice.
 */
export function useTicketsPorVencer(horas = 24) {
  return useQuery({
    queryKey: ['tickets'],
    queryFn: () => ticketService.getTickets(),
    select: (tickets): number => {
      const limite = Date.now() + horas * 60 * 60 * 1000;
      return tickets.filter(
        (t) =>
          !t.estado.es_estado_final &&
          t.fecha_vencimiento_sla != null &&
          new Date(t.fecha_vencimiento_sla).getTime() <= limite,
      ).length;
    },
  });
}

/**
 * Tiempo promedio de resolución (MTTR): promedio de (fecha_cierre - fecha_creacion)
 * en milisegundos sobre los tickets finalizados. Devuelve null si no hay finalizados.
 */
export function useTiempoPromedioResolucion() {
  return useQuery({
    queryKey: ['tickets'],
    queryFn: () => ticketService.getTickets(),
    select: (tickets): number | null => {
      const finalizados = tickets.filter(
        (t) => t.estado.es_estado_final && t.fecha_cierre,
      );
      if (finalizados.length === 0) return null;
      const totalMs = finalizados.reduce(
        (acc, t) =>
          acc +
          (new Date(t.fecha_cierre as string).getTime() -
            new Date(t.fecha_creacion).getTime()),
        0,
      );
      return totalMs / finalizados.length;
    },
  });
}
