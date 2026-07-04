import {
    IsInt,
    IsNotEmpty,
    IsPositive,
} from 'class-validator';

export class UpdatePriorityDto {
    @IsInt()
    @IsPositive()
    @IsNotEmpty()
    id_prioridad!: number;
}
