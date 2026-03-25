import api from '@/lib/api';
import { ApiResponse, PaginatedResponse, PaginationParams, Product, ProductUnit } from '@/types';

export interface ProductsParams extends PaginationParams {
  search?: string;
  categoryId?: string;
  isActive?: boolean;
}

export interface CreateProductDto {
  sku: string;
  barcode?: string;
  name: string;
  description?: string;
  categoryId?: string;
  baseUnit: string;
  imageUrl?: string;
  minStock?: number;
  maxStock?: number;
  units?: CreateProductUnitDto[];
}

export interface UpdateProductDto extends Partial<CreateProductDto> {}

export interface CreateProductUnitDto {
  unitName: string;
  conversionRate: number;
  barcode?: string;
  salePrice: number;
  isDefault?: boolean;
  sortOrder?: number;
}

export interface UpdateProductUnitDto extends Partial<CreateProductUnitDto> {}

export const productsService = {
  getAll(params?: ProductsParams) {
    return api
      .get<ApiResponse<PaginatedResponse<Product>>>('/products', { params })
      .then((r) => r.data);
  },

  getById(id: string) {
    return api.get<ApiResponse<Product>>(`/products/${id}`).then((r) => r.data);
  },

  search(query: string, params?: PaginationParams) {
    return api
      .get<ApiResponse<Product[]>>('/products/search', {
        params: { q: query, ...params },
      })
      .then((r) => r.data);
  },

  create(data: CreateProductDto) {
    return api.post<ApiResponse<Product>>('/products', data).then((r) => r.data);
  },

  update(id: string, data: UpdateProductDto) {
    return api.patch<ApiResponse<Product>>(`/products/${id}`, data).then((r) => r.data);
  },

  deactivate(id: string) {
    return api.patch<ApiResponse<Product>>(`/products/${id}/deactivate`).then((r) => r.data);
  },

  addUnit(productId: string, data: CreateProductUnitDto) {
    return api
      .post<ApiResponse<ProductUnit>>(`/products/${productId}/units`, data)
      .then((r) => r.data);
  },

  updateUnit(productId: string, unitId: string, data: UpdateProductUnitDto) {
    return api
      .patch<ApiResponse<ProductUnit>>(`/products/${productId}/units/${unitId}`, data)
      .then((r) => r.data);
  },

  removeUnit(productId: string, unitId: string) {
    return api
      .delete<ApiResponse<null>>(`/products/${productId}/units/${unitId}`)
      .then((r) => r.data);
  },

  importExcel(file: File) {
    const form = new FormData();
    form.append('file', file);
    return api
      .post<ApiResponse<{ created: number; updated: number; errors: string[] }>>(
        '/products/import',
        form,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      )
      .then((r) => r.data);
  },

  uploadImage(productId: string, file: File) {
    const form = new FormData();
    form.append('image', file);
    return api
      .post<ApiResponse<{ imageUrl: string }>>(
        `/products/${productId}/image`,
        form,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      )
      .then((r) => r.data);
  },

  downloadTemplate() {
    return api
      .get('/products/import/template', { responseType: 'blob' })
      .then((r) => r.data as Blob);
  },
};
