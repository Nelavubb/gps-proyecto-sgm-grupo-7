import { z } from 'zod';

export const loginSchema = z.object({
  email: z
    .string()
    .min(1, 'El correo es obligatorio.')
    .email('Formato de correo inválido.'),
  password: z
    .string()
    .min(1, 'La contraseña es obligatoria.')
    .max(64, 'La contraseña no puede superar los 64 caracteres.'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
