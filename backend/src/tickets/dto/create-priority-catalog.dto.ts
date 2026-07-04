import { IsInt, IsNotEmpty, IsPositive, IsString, MaxLength } from 'class-validator';

export class CreatePriorityCatalogDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(50)
    nombre_prioridad!: string;

    @IsInt()
    @IsPositive()
    @IsNotEmpty()
    tiempo_sla_horas!: number;
}
