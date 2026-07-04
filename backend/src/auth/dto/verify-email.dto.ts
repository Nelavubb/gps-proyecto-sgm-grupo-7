import { IsEmail, IsNotEmpty, IsString, Length } from 'class-validator';

export class VerifyEmailDto {
  @IsString({ message: 'El email debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'El email es obligatorio.' })
  @IsEmail(
    {},
    { message: 'El formato del email no es válido.' },
  )
  email!: string;

  @IsString({ message: 'El código debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'El código es obligatorio.' })
  @Length(6, 6, { message: 'El código debe tener exactamente 6 dígitos.' })
  codigo!: string;
}
