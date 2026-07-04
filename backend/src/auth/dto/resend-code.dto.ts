import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class ResendCodeDto {
  @IsString({ message: 'El email debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'El email es obligatorio.' })
  @IsEmail(
    {},
    { message: 'El formato del email no es válido.' },
  )
  email!: string;
}
