import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterUserDto {
  @IsString({ message: 'El nombre debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'El nombre es obligatorio.' })
  @MaxLength(80, { message: 'El nombre no puede superar los 80 caracteres.' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  nombre!: string;

  @IsString({ message: 'El apellido debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'El apellido es obligatorio.' })
  @MaxLength(80, {
    message: 'El apellido no puede superar los 80 caracteres.',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  apellido!: string;

  @IsString({ message: 'El email debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'El email es obligatorio.' })
  @MaxLength(150, { message: 'El email no puede superar los 150 caracteres.' })
  @Matches(/^\S+$/, {
    message: 'El email no puede contener espacios al inicio o al final.',
  })
  @IsEmail(
    {},
    {
      message:
        'El formato del email no es valido. Ejemplo esperado: usuario@dominio.com.',
    },
  )
  email!: string;

  @IsString({ message: 'La contrasena debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'La contrasena es obligatoria.' })
  @MinLength(8, {
    message: 'La contrasena debe tener entre 8 y 64 caracteres.',
  })
  @MaxLength(64, {
    message: 'La contrasena debe tener entre 8 y 64 caracteres.',
  })
  @Matches(/^\S+$/, {
    message: 'La contrasena no puede contener espacios.',
  })
  @Matches(/[a-z]/, {
    message: 'La contrasena debe incluir al menos una letra minuscula.',
  })
  @Matches(/[A-Z]/, {
    message: 'La contrasena debe incluir al menos una letra mayuscula.',
  })
  @Matches(/\d/, {
    message: 'La contrasena debe incluir al menos un numero.',
  })
  @Matches(/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/, {
    message:
      'La contrasena debe incluir al menos un caracter especial (!@#$%^&*...).',
  })
  password!: string;

  @IsOptional()
  @IsString({ message: 'El telefono debe ser una cadena de texto.' })
  @MaxLength(20, {
    message: 'El telefono no puede superar los 20 caracteres.',
  })
  telefono?: string;
}
