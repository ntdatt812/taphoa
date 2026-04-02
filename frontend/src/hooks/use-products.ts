import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  productsService,
  ProductsParams,
  CreateProductDto,
  UpdateProductDto,
  CreateProductUnitDto,
  UpdateProductUnitDto,
} from '@/services/products.service';
import { PaginationParams } from '@/types';

export function useImportProducts() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => productsService.importExcel(file),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['products'] }),
  });
}

export function useUploadProductImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, file }: { productId: string; file: File }) =>
      productsService.uploadImage(productId, file),
    onSuccess: (_, { productId }) => {
      qc.invalidateQueries({ queryKey: ['products', productId] });
      qc.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useProducts(params?: ProductsParams) {
  return useQuery({
    queryKey: ['products', params],
    queryFn: () => productsService.getAll(params),
  });
}

export function useProduct(id: string) {
  return useQuery({
    queryKey: ['products', id],
    queryFn: () => productsService.getById(id),
    enabled: !!id,
  });
}

export function useSearchProducts(query: string, params?: PaginationParams) {
  return useQuery({
    queryKey: ['products', 'search', query, params],
    queryFn: () => productsService.search(query, params),
    enabled: query.length > 0,
  });
}

export function useCreateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateProductDto) => productsService.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['products'] }),
  });
}

export function useUpdateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateProductDto }) =>
      productsService.update(id, data),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['products', id] });
    },
  });
}

export function useDeactivateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => productsService.deactivate(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['products'] }),
  });
}

export function useAddUnit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, data }: { productId: string; data: CreateProductUnitDto }) =>
      productsService.addUnit(productId, data),
    onSuccess: (_, { productId }) => {
      qc.invalidateQueries({ queryKey: ['products', productId] });
      qc.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useUpdateUnit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      productId,
      unitId,
      data,
    }: {
      productId: string;
      unitId: string;
      data: UpdateProductUnitDto;
    }) => productsService.updateUnit(productId, unitId, data),
    onSuccess: (_, { productId }) => {
      qc.invalidateQueries({ queryKey: ['products', productId] });
    },
  });
}

export function useRemoveUnit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, unitId }: { productId: string; unitId: string }) =>
      productsService.removeUnit(productId, unitId),
    onSuccess: (_, { productId }) => {
      qc.invalidateQueries({ queryKey: ['products', productId] });
    },
  });
}
