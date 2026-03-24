import api from '@/lib/api';
import { ApiResponse, Category, PaginatedResponse, PaginationParams } from '@/types';

export interface CreateCategoryDto {
  name: string;
  description?: string;
  parentId?: string;
  sortOrder?: number;
}

export interface UpdateCategoryDto extends Partial<CreateCategoryDto> {}

export const categoriesService = {
  getAll(params?: PaginationParams & { isActive?: boolean }) {
    return api
      .get<ApiResponse<PaginatedResponse<Category>>>('/categories', { params })
      .then((r) => r.data);
  },

  getTree() {
    return api.get<ApiResponse<Category[]>>('/categories/tree').then((r) => r.data);
  },

  getById(id: string) {
    return api.get<ApiResponse<Category>>(`/categories/${id}`).then((r) => r.data);
  },

  create(data: CreateCategoryDto) {
    return api.post<ApiResponse<Category>>('/categories', data).then((r) => r.data);
  },

  update(id: string, data: UpdateCategoryDto) {
    return api.patch<ApiResponse<Category>>(`/categories/${id}`, data).then((r) => r.data);
  },

  delete(id: string) {
    return api.delete<ApiResponse<null>>(`/categories/${id}`).then((r) => r.data);
  },
};
