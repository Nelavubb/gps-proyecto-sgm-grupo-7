import { IsEmail, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateMeDto {
  @IsString()
  @IsOptional()
  @MaxLength(80)
  nombre?: string;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  apellido?: string;

  @IsEmail()
  @IsOptional()
  @MaxLength(150)
  email?: string;

  @IsString()
  @IsOptional()
  @MaxLength(20)
  telefono?: string | null;
}
