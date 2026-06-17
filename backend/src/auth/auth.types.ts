import type { AllowedRole } from './dto/register-user.dto';

export interface RegisterUserResponse {
  access_token: string;
  user: {
    id: number;
    nombre: string;
    apellido: string;
    email: string;
    telefono: string | null;
    activo: boolean;
    fecha_registro: Date;
    role: AllowedRole;
  };
}
