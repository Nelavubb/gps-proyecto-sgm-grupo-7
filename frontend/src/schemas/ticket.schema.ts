import { z } from 'zod';

export const createTicketSchema = z.object({
  titulo: z
    .string()
    .min(1, 'El título es obligatorio')
    .max(200, 'El título no puede exceder los 200 caracteres'),
  descripcion: z.string().min(1, 'La descripción es obligatoria'),
  ubicacion_texto: z
    .string()
    .min(1, 'La ubicación es obligatoria')
    .max(255, 'La ubicación no puede exceder los 255 caracteres'),
  ids_categorias: z.array(z.number()),
  id_prioridad: z.number().positive(),
  id_estado: z.number().positive(),
});

export type CreateTicketFormValues = z.infer<typeof createTicketSchema>;
