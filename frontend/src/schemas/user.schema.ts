import { z } from 'zod';

const passwordRules = z
  .string()
  .min(12, 'La contraseña debe tener entre 12 y 64 caracteres.')
  .max(64, 'La contraseña debe tener entre 12 y 64 caracteres.')
  .refine((v) => !/\s/.test(v), {
    message: 'La contraseña no puede contener espacios.',
  })
  .regex(/[a-z]/, 'La contraseña debe incluir al menos una letra minúscula.')
  .regex(/[A-Z]/, 'La contraseña debe incluir al menos una letra mayúscula.')
  .regex(/\d/, 'La contraseña debe incluir al menos un número.')
  .regex(/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/, {
    message:
      'La contraseña debe incluir al menos un carácter especial (!@#$%^&*...).',
  });

export const createUserSchema = z.object({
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
    .email('Formato de correo inválido.'),
  password: passwordRules,
  telefono: z
    .string()
    .max(20, 'El teléfono no puede superar los 20 caracteres.')
    .optional()
    .or(z.literal('')),
  id_rol: z.coerce.number().min(1, 'Selecciona un rol.'),
  categorias: z.array(z.string()).optional(),
});

export const editUserSchema = z.object({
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
    .email('Formato de correo inválido.'),
  password: passwordRules.optional().or(z.literal('')),
  telefono: z
    .string()
    .max(20, 'El teléfono no puede superar los 20 caracteres.')
    .optional()
    .or(z.literal('')),
  id_rol: z.coerce.number().min(1, 'Selecciona un rol.'),
  categorias: z.array(z.string()).optional(),
  activo: z.boolean(),
});

export type CreateUserFormValues = z.infer<typeof createUserSchema>;
export type EditUserFormValues = z.infer<typeof editUserSchema>;
