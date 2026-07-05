import { z } from 'zod';

export const verifyEmailSchema = z.object({
  codigo: z
    .string()
    .min(1, 'El código es obligatorio.')
    .length(6, 'El código debe tener exactamente 6 dígitos.')
    .regex(/^\d{6}$/, 'El código debe ser numérico.'),
});

export type VerifyEmailFormValues = z.infer<typeof verifyEmailSchema>;
