import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  customersService,
  CustomersParams,
  CreateCustomerDto,
  UpdateCustomerDto,
} from '@/services/customers.service';
import { PaginationParams } from '@/types';

export function useCustomers(params?: CustomersParams) {
  return useQuery({
    queryKey: ['customers', params],
    queryFn: () => customersService.getAll(params),
  });
}

export function useCustomer(id: string) {
  return useQuery({
    queryKey: ['customers', id],
    queryFn: () => customersService.getById(id),
    enabled: !!id,
  });
}

export function useCreateCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateCustomerDto) => customersService.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['customers'] }),
  });
}

export function useUpdateCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateCustomerDto }) =>
      customersService.update(id, data),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['customers'] });
      qc.invalidateQueries({ queryKey: ['customers', id] });
    },
  });
}

export function useDeactivateCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => customersService.deactivate(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['customers'] }),
  });
}

export function useCustomerDebts(id: string, params?: PaginationParams) {
  return useQuery({
    queryKey: ['customers', id, 'debts', params],
    queryFn: () => customersService.getDebts(id, params),
    enabled: !!id,
  });
}
