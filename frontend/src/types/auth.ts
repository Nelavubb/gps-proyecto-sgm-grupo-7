export type UserRole = 'SUPERADMIN' | 'ADMIN' | 'TECNICO' | 'USUARIO';

export interface User {
  id: number;
  nombre: string;
  apellido: string;
  email: string;
  telefono: string | null;
  activo: boolean;
  fecha_registro: string;
  role: UserRole;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: User;
}

export interface RegisterCredentials {
  nombre: string;
  apellido: string;
  email: string;
  telefono?: string;
  password: string;
  role?: UserRole;
}

export type RegisterResponse = LoginResponse;

export interface ApiError {
  statusCode: number;
  message: string | string[];
  error?: string;
}
