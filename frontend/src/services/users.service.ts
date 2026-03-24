import api from '@/lib/api';
import { ApiResponse, PaginatedResponse, PaginationParams, User, UserRole } from '@/types';

export interface UsersParams extends PaginationParams {
  search?: string;
  role?: UserRole;
  isActive?: boolean;
}

export interface CreateUserDto {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  role: UserRole;
}

export interface UpdateUserDto {
  fullName?: string;
  phone?: string;
  role?: UserRole;
  password?: string;
}

export const usersService = {
  getAll(params?: UsersParams) {
    return api
      .get<ApiResponse<PaginatedResponse<User>>>('/users', { params })
      .then((r) => r.data);
  },

  getById(id: string) {
    return api.get<ApiResponse<User>>(`/users/${id}`).then((r) => r.data);
  },

  create(data: CreateUserDto) {
    return api.post<ApiResponse<User>>('/users', data).then((r) => r.data);
  },

  update(id: string, data: UpdateUserDto) {
    return api.patch<ApiResponse<User>>(`/users/${id}`, data).then((r) => r.data);
  },

  deactivate(id: string) {
    return api.patch<ApiResponse<User>>(`/users/${id}/deactivate`).then((r) => r.data);
  },
};
