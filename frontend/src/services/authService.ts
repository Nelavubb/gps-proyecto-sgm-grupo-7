import { api } from '../lib/axios';
import type {
  LoginCredentials,
  LoginResponse,
  RegisterCredentials,
  RegisterResponse,
  User,
} from '../types/auth';

export const authService = {
  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    const { data } = await api.post<LoginResponse>('/auth/login', credentials);
    return data;
  },

  async logout(): Promise<void> {
    await api.post('/auth/logout');
  },

  async me(): Promise<User> {
    const { data } = await api.post<{ user: User }>('/auth/me');
    return data.user;
  },

  async register(
    credentials: RegisterCredentials,
  ): Promise<RegisterResponse> {
    const { data } = await api.post<RegisterResponse>(
      '/auth/register',
      credentials,
    );
    return data;
  },
};
