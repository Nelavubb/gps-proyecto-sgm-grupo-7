import { z } from 'zod';

export const createTicketSchema = z.object({
  titulo: z
    .string()
    .min(1, 'El título es obligatorio')
    .max(200, 'El título no puede exceder los 200 caracteres'),
  descripcion: z.string().min(1, 'La descripción es obligatoria'),
  id_ubicacion: z.coerce.number().positive('Selecciona una ubicación'),
  ids_categorias: z
    .array(z.number())
    .min(1, 'Selecciona al menos una categoría'),
  id_prioridad: z.number().positive(),
  id_estado: z.number().positive(),
});

export type CreateTicketFormValues = z.infer<typeof createTicketSchema>;
