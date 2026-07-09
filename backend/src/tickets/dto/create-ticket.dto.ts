import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  MaxLength,
  IsInt,
  IsPositive,
  Min,
  Max,
  IsArray,
} from 'class-validator';

export class CreateTicketDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  titulo!: string;

  @IsString()
  @IsNotEmpty()
  descripcion!: string;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  ubicacion_texto?: string;

  @IsInt()
  @IsPositive()
  @IsNotEmpty()
  id_ubicacion!: number;

  @IsNumber()
  @IsOptional()
  @Min(-90)
  @Max(90)
  latitud?: number;

  @IsNumber()
  @IsOptional()
  @Min(-180)
  @Max(180)
  longitud?: number;

  @IsArray()
  @IsInt({ each: true })
  @IsNotEmpty()
  ids_categorias!: number[];

  @IsInt()
  @IsPositive()
  @IsNotEmpty()
  id_prioridad!: number;

  @IsInt()
  @IsPositive()
  @IsNotEmpty()
  id_estado!: number;
}
