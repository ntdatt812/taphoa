import api from '@/lib/api';
import { ApiResponse, LoginRequest, LoginResponse, User } from '@/types';

export const authService = {
  login(data: LoginRequest) {
    return api.post<ApiResponse<LoginResponse>>('/auth/login', data).then((r) => r.data);
  },

  refresh(refreshToken: string) {
    return api
      .post<ApiResponse<LoginResponse>>('/auth/refresh', { refreshToken })
      .then((r) => r.data);
  },

  logout() {
    return api.post<ApiResponse<null>>('/auth/logout').then((r) => r.data);
  },

  getMe() {
    return api.get<ApiResponse<User>>('/auth/me').then((r) => r.data);
  },
};
