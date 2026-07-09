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
  RequestResetPasswordRequest,
  ResetPasswordRequest,
  ChangePasswordRequest,
  BasicMessageResponse,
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

  async requestPasswordReset(
    request: RequestResetPasswordRequest,
  ): Promise<BasicMessageResponse> {
    const { data } = await api.post<BasicMessageResponse>(
      '/auth/request-reset-password',
      request,
    );
    return data;
  },

  async resetPassword(
    request: ResetPasswordRequest,
  ): Promise<BasicMessageResponse> {
    const { data } = await api.post<BasicMessageResponse>(
      '/auth/reset-password',
      request,
    );
    return data;
  },

  async changePassword(
    request: ChangePasswordRequest,
  ): Promise<BasicMessageResponse> {
    const { data } = await api.post<BasicMessageResponse>(
      '/auth/change-password',
      request,
    );
    return data;
  },
};
