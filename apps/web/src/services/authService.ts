import type { AuthSessionResponse, AuthUser } from '@ledgerx/shared';
import type { LoginInput, RegisterInput } from '@ledgerx/validation';
import { apiRequest } from './apiClient';

export const authService = {
  register(input: RegisterInput): Promise<AuthSessionResponse> {
    return apiRequest<AuthSessionResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  login(input: LoginInput): Promise<AuthSessionResponse> {
    return apiRequest<AuthSessionResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  logout(): Promise<{ success: true }> {
    return apiRequest<{ success: true }>('/auth/logout', {
      method: 'POST',
    });
  },

  me(): Promise<AuthUser> {
    return apiRequest<AuthUser>('/auth/me');
  },
};
