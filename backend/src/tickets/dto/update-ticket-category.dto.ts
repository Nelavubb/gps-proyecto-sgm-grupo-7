import { IsArray, IsInt, ArrayMinSize } from 'class-validator';

export class UpdateTicketCategoryDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsInt({ each: true })
  ids_categorias!: number[];
}
