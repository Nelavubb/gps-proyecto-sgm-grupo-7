import { IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpdateTicketStatusDto {
    @IsInt()
    @IsNotEmpty()
    id_estado!: number;

    @IsString()
    @IsOptional()
    comentario_cierre?: string;
}
