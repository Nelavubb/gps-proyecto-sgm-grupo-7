import { IsBoolean } from 'class-validator';
import { Transform } from 'class-transformer';

export class ToggleActivoDto {
  @Transform(({ value }: { value: unknown }) => {
    if (typeof value === 'string') {
      return value.toLowerCase() === 'true';
    }
    return value;
  })
  @IsBoolean({ message: 'El campo "activo" debe ser un valor booleano.' })
  activo!: boolean;
}
