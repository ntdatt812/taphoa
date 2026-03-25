'use client';

import * as React from 'react';
import { Check, ChevronsUpDown, User, UserPlus } from 'lucide-react';
import { cn, formatCurrency } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useCustomers, useCreateCustomer } from '@/hooks/use-customers';
import { usePosStore } from '@/stores/pos-store';
import { Customer } from '@/types';
import { toast } from 'sonner';

interface CustomerSelectProps {
  onCustomerSelect?: (customer: Customer | null) => void;
}

export function CustomerSelect({ onCustomerSelect }: CustomerSelectProps) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [showCreate, setShowCreate] = React.useState(false);
  const [newName, setNewName] = React.useState('');
  const [newPhone, setNewPhone] = React.useState('');

  const { customerId, customerName, setCustomer } = usePosStore();
  const { data: customersData } = useCustomers({ search, limit: 20 });
  const customers = customersData?.data?.data ?? [];
  const createCustomer = useCreateCustomer();

  const handleSelect = (id: string | null, name: string, customer: Customer | null) => {
    setCustomer(id, name);
    setOpen(false);
    setSearch('');
    setShowCreate(false);
    onCustomerSelect?.(customer);
  };

  const handleQuickCreate = async () => {
    if (!newName.trim()) return;
    try {
      const result = await createCustomer.mutateAsync({
        name: newName.trim(),
        phone: newPhone.trim() || undefined,
      });
      const created = result.data;
      toast.success(`Đã thêm khách hàng "${created.name}"`);
      handleSelect(created.id, created.name, created);
      setNewName('');
      setNewPhone('');
      setShowCreate(false);
    } catch {
      toast.error('Không thể tạo khách hàng');
    }
  };

  return (
    <Popover open={open} onOpenChange={(v) => { setOpen(v); if (!v) setShowCreate(false); }}>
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
        {showCreate ? (
          <div className="p-3 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <UserPlus className="h-4 w-4" />
              Thêm khách hàng mới
            </div>
            <div className="space-y-2">
              <div>
                <Label className="text-xs">Tên khách hàng *</Label>
                <Input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Nhập tên"
                  className="h-8 mt-1"
                  autoFocus
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleQuickCreate(); } }}
                />
              </div>
              <div>
                <Label className="text-xs">Số điện thoại</Label>
                <Input
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="0xxx xxx xxx"
                  className="h-8 mt-1"
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleQuickCreate(); } }}
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => setShowCreate(false)}
              >
                Huỷ
              </Button>
              <Button
                size="sm"
                className="flex-1"
                disabled={!newName.trim() || createCustomer.isPending}
                onClick={handleQuickCreate}
              >
                {createCustomer.isPending ? 'Đang tạo...' : 'Tạo & chọn'}
              </Button>
            </div>
          </div>
        ) : (
          <Command>
            <CommandInput
              placeholder="Tìm khách hàng..."
              value={search}
              onValueChange={setSearch}
            />
            <CommandList>
              <CommandEmpty>
                <div className="py-2 text-center">
                  <p className="text-sm text-muted-foreground mb-2">Không tìm thấy</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1"
                    onClick={() => { setNewName(search); setShowCreate(true); }}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Thêm &ldquo;{search}&rdquo;
                  </Button>
                </div>
              </CommandEmpty>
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
            <div className="border-t p-1.5">
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start gap-2 text-muted-foreground hover:text-foreground"
                onClick={() => setShowCreate(true)}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Thêm khách hàng mới
              </Button>
            </div>
          </Command>
        )}
      </PopoverContent>
    </Popover>
  );
}
