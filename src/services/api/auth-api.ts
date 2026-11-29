import { apiRequest } from './client';

export type ApiUser = { id: string; name: string; email: string };
export type AuthResponse = { user: ApiUser; accessToken: string; refreshToken: string; expiresIn: number };

export const authApi = {
  register: (body: { name: string; email: string; password: string }) =>
    apiRequest<AuthResponse>('/api/v1/auth/register', { method: 'POST', json: body, auth: false }),

  login: (body: { email: string; password: string }) =>
    apiRequest<AuthResponse>('/api/v1/auth/login', { method: 'POST', json: body, auth: false }),

  logout: (refreshToken: string) =>
    apiRequest<null>('/api/v1/auth/logout', { method: 'POST', json: { refreshToken }, auth: false }),

  me: () => apiRequest<ApiUser>('/api/v1/me'),

  updateName: (name: string) => apiRequest<ApiUser>('/api/v1/me', { method: 'PATCH', json: { name } }),

  deleteAccount: (password: string) => apiRequest<null>('/api/v1/me', { method: 'DELETE', json: { password } }),
};
