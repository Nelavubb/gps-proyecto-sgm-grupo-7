import { z } from 'zod';

const allowedRoles = ['SUPERADMIN', 'ADMIN', 'TECNICO', 'USUARIO'] as const;

export const registerSchema = z.object({
  nombre: z
    .string()
    .min(1, 'El nombre es obligatorio.')
    .max(80, 'El nombre no puede superar los 80 caracteres.'),
  apellido: z
    .string()
    .min(1, 'El apellido es obligatorio.')
    .max(80, 'El apellido no puede superar los 80 caracteres.'),
  email: z
    .string()
    .min(1, 'El correo es obligatorio.')
    .max(150, 'El correo no puede superar los 150 caracteres.')
    .email('Formato de correo inválido.')
    .refine((value) => !/^\s|\s$/.test(value), {
      message: 'El correo no puede contener espacios al inicio o al final.',
    }),
  telefono: z
    .string()
    .max(20, 'El teléfono no puede superar los 20 caracteres.')
    .optional()
    .or(z.literal('')),
  password: z
    .string()
    .min(12, 'La contraseña debe tener entre 12 y 64 caracteres.')
    .max(64, 'La contraseña debe tener entre 12 y 64 caracteres.')
    .refine((value) => !/\s/.test(value), {
      message: 'La contraseña no puede contener espacios.',
    })
    .regex(/[a-z]/, 'La contraseña debe incluir al menos una letra minúscula.')
    .regex(/[A-Z]/, 'La contraseña debe incluir al menos una letra mayúscula.')
    .regex(/\d/, 'La contraseña debe incluir al menos un número.')
    .regex(/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/, {
      message:
        'La contraseña debe incluir al menos un caracter especial (!@#$%^&*...).',
    }),
  role: z.enum(allowedRoles).optional(),
});

export type RegisterFormValues = z.infer<typeof registerSchema>;