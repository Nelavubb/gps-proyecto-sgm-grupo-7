import { z } from 'zod';

export const categoriaSchema = z.object({
  nombre_categoria: z
    .string()
    .min(4, 'El nombre debe tener más de 3 caracteres.')
    .max(100, 'El nombre no puede superar los 100 caracteres.'),
  descripcion: z
    .string()
    .max(255, 'La descripción no puede superar los 255 caracteres.')
    .optional()
    .or(z.literal('')),
});

export const ubicacionSchema = z.object({
  nombre: z
    .string()
    .min(1, 'El nombre es obligatorio.')
    .max(150, 'El nombre no puede superar los 150 caracteres.'),
});

export const prioridadSchema = z.object({
  nombre_prioridad: z
    .string()
    .min(1, 'El nombre es obligatorio.')
    .max(50, 'El nombre no puede superar los 50 caracteres.'),
  tiempo_sla_horas: z.coerce
    .number()
    .min(0, 'El tiempo SLA debe ser 0 o mayor.')
    .int('Debe ser un número entero.'),
});

export type CategoriaFormValues = z.infer<typeof categoriaSchema>;
export type UbicacionFormValues = z.infer<typeof ubicacionSchema>;
export type PrioridadFormValues = z.infer<typeof prioridadSchema>;
