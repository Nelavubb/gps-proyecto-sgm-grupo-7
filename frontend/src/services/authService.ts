import { api } from '../lib/axios';
import type {
  LoginCredentials,
  LoginResponse,
  RegisterCredentials,
  RegisterResponse,
  ResendCodeRequest,
  ResendCodeResponse,
  User,
  VerifyEmailRequest,
  VerifyEmailResponse,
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

  async verifyEmail(
    request: VerifyEmailRequest,
  ): Promise<VerifyEmailResponse> {
    const { data } = await api.post<VerifyEmailResponse>(
      '/auth/verify-email',
      request,
    );
    return data;
  },

  async resendCode(
    request: ResendCodeRequest,
  ): Promise<ResendCodeResponse> {
    const { data } = await api.post<ResendCodeResponse>(
      '/auth/resend-code',
      request,
    );
    return data;
  },
};
