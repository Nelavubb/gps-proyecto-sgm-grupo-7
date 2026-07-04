import { IsInt, IsOptional, IsPositive, IsString, MaxLength } from 'class-validator';

export class UpdatePriorityCatalogDto {
    @IsString()
    @IsOptional()
    @MaxLength(50)
    nombre_prioridad?: string;

    @IsInt()
    @IsPositive()
    @IsOptional()
    tiempo_sla_horas?: number;
}
