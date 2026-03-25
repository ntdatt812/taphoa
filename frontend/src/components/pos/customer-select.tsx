'use client';

import * as React from 'react';
import { Check, ChevronsUpDown, User } from 'lucide-react';
import { cn, formatCurrency } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useCustomers } from '@/hooks/use-customers';
import { usePosStore } from '@/stores/pos-store';
import { Customer } from '@/types';

interface CustomerSelectProps {
  onCustomerSelect?: (customer: Customer | null) => void;
}

export function CustomerSelect({ onCustomerSelect }: CustomerSelectProps) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');

  const { customerId, customerName, setCustomer } = usePosStore();
  const { data: customersData } = useCustomers({ search, limit: 20 });
  const customers = customersData?.data?.data ?? [];

  const handleSelect = (id: string | null, name: string, customer: Customer | null) => {
    setCustomer(id, name);
    setOpen(false);
    setSearch('');
    onCustomerSelect?.(customer);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between h-10 font-normal"
        >
          <div className="flex items-center gap-2 min-w-0">
            <User className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="truncate">
              {customerId ? customerName : 'Khách lẻ'}
            </span>
          </div>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[340px] p-0" align="start">
        <Command>
          <CommandInput
            placeholder="Tìm khách hàng..."
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            <CommandEmpty>Không tìm thấy khách hàng</CommandEmpty>
            <CommandGroup>
              <CommandItem
                value="__khach_le__"
                onSelect={() => handleSelect(null, '', null)}
                className="cursor-pointer"
              >
                <Check
                  className={cn(
                    'mr-2 h-4 w-4',
                    !customerId ? 'opacity-100' : 'opacity-0',
                  )}
                />
                <div className="flex flex-col">
                  <span className="font-medium">Khách lẻ</span>
                  <span className="text-xs text-muted-foreground">Không lưu thông tin</span>
                </div>
              </CommandItem>
              {customers.map((customer) => (
                <CommandItem
                  key={customer.id}
                  value={`${customer.name} ${customer.phone ?? ''}`}
                  onSelect={() => handleSelect(customer.id, customer.name, customer)}
                  className="cursor-pointer"
                >
                  <Check
                    className={cn(
                      'mr-2 h-4 w-4 shrink-0',
                      customerId === customer.id ? 'opacity-100' : 'opacity-0',
                    )}
                  />
                  <div className="flex flex-col min-w-0">
                    <span className="font-medium truncate">{customer.name}</span>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      {customer.phone && <span>{customer.phone}</span>}
                      {customer.discountPercent > 0 && (
                        <span className="text-blue-500">CK {customer.discountPercent}%</span>
                      )}
                      {customer.currentDebt > 0 && (
                        <span className="text-red-500">
                          Nợ: {formatCurrency(customer.currentDebt)}
                        </span>
                      )}
                    </div>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
