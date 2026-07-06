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
}

export interface RegisterResponse {
  message: string;
  email: string;
}

export interface VerifyEmailRequest {
  email: string;
  codigo: string;
}

export interface VerifyEmailResponse {
  message: string;
  user: User;
}

export interface ResendCodeRequest {
  email: string;
}

export interface ResendCodeResponse {
  message: string;
}

export interface ApiError {
  statusCode: number;
  message: string | string[];
  error?: string;
}
