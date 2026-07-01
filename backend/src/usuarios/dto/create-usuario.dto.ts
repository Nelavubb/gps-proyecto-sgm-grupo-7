import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateUsuarioDto {
  @IsString({ message: 'El nombre debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'El nombre es obligatorio.' })
  @MaxLength(80, { message: 'El nombre no puede superar los 80 caracteres.' })
  nombre!: string;

  @IsString({ message: 'El apellido debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'El apellido es obligatorio.' })
  @MaxLength(80, {
    message: 'El apellido no puede superar los 80 caracteres.',
  })
  apellido!: string;

  @IsString({ message: 'El email debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'El email es obligatorio.' })
  @MaxLength(150, { message: 'El email no puede superar los 150 caracteres.' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail(
    {},
    {
      message:
        'El formato del email no es valido. Ejemplo esperado: usuario@dominio.com.',
    },
  )
  email!: string;

  @IsString({ message: 'La contraseña debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'La contraseña es obligatoria.' })
  @MinLength(12, {
    message: 'La contraseña debe tener entre 12 y 64 caracteres.',
  })
  @MaxLength(64, {
    message: 'La contraseña debe tener entre 12 y 64 caracteres.',
  })
  @Matches(/^\S+$/, { message: 'La contraseña no puede contener espacios.' })
  @Matches(/[a-z]/, {
    message: 'La contraseña debe incluir al menos una letra minúscula.',
  })
  @Matches(/[A-Z]/, {
    message: 'La contraseña debe incluir al menos una letra mayúscula.',
  })
  @Matches(/\d/, {
    message: 'La contraseña debe incluir al menos un número.',
  })
  @Matches(/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/, {
    message:
      'La contraseña debe incluir al menos un carácter especial (!@#$%^&*...).',
  })
  password!: string;

  @IsOptional()
  @IsString({ message: 'El teléfono debe ser una cadena de texto.' })
  @MaxLength(20, { message: 'El teléfono no puede superar los 20 caracteres.' })
  @Matches(/^[\d\s+\-()]+$/, {
    message: 'El teléfono contiene caracteres no válidos.',
  })
  telefono?: string;

  @Type(() => Number)
  @IsInt({ message: 'El id_rol debe ser un número entero.' })
  @Min(1, { message: 'El id_rol debe ser un entero positivo.' })
  id_rol!: number;

  @IsOptional()
  @IsArray({ message: 'Las especialidades deben ser un arreglo.' })
  @ArrayMaxSize(20, {
    message: 'No se pueden asignar más de 20 especialidades.',
  })
  @ArrayUnique({ message: 'No se permiten especialidades duplicadas.' })
  @IsString({ each: true, message: 'Cada especialidad debe ser un texto.' })
  @Transform(({ value }: { value: unknown }) => {
    if (!Array.isArray(value)) return value;
    return (value as unknown[]).map((v: unknown) =>
      typeof v === 'string' ? v.trim().toLowerCase() : v,
    );
  })
  especialidades?: string[];
}
