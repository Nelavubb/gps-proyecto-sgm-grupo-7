import { IsUUID, IsNotEmpty } from 'class-validator';

export class AssignTecnicoDto {
    @IsUUID()
    @IsNotEmpty()
    uuid_tecnico!: string;
}
