import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  suppliersService,
  SuppliersParams,
  CreateSupplierDto,
  UpdateSupplierDto,
} from '@/services/suppliers.service';
import { PaginationParams } from '@/types';

export function useSuppliers(params?: SuppliersParams) {
  return useQuery({
    queryKey: ['suppliers', params],
    queryFn: () => suppliersService.getAll(params),
  });
}

export function useSupplier(id: string) {
  return useQuery({
    queryKey: ['suppliers', id],
    queryFn: () => suppliersService.getById(id),
    enabled: !!id,
  });
}

export function useCreateSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateSupplierDto) => suppliersService.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['suppliers'] }),
  });
}

export function useUpdateSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateSupplierDto }) =>
      suppliersService.update(id, data),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['suppliers'] });
      qc.invalidateQueries({ queryKey: ['suppliers', id] });
    },
  });
}

export function useDeactivateSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => suppliersService.deactivate(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['suppliers'] }),
  });
}

export function useSupplierDebts(id: string, params?: PaginationParams) {
  return useQuery({
    queryKey: ['suppliers', id, 'debts', params],
    queryFn: () => suppliersService.getDebts(id, params),
    enabled: !!id,
  });
}
