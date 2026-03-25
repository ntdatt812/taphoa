'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Plus, Pencil, Eye, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { useSuppliers, useCreateSupplier, useUpdateSupplier } from '@/hooks/use-suppliers';
import { Supplier } from '@/types';
import { formatCurrency } from '@/lib/utils';

const schema = z.object({
  name: z.string().min(1, 'Tên không được để trống'),
  phone: z.string().optional(),
  email: z.string().email('Email không hợp lệ').optional().or(z.literal('')),
  address: z.string().optional(),
  contactPerson: z.string().optional(),
  taxCode: z.string().optional(),
  note: z.string().optional(),
});
type FormValues = z.infer<typeof schema>;

export default function SuppliersPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);

  const { data, isLoading } = useSuppliers({ search: search || undefined, page, limit: 20 });
  const createSupplier = useCreateSupplier();
  const updateSupplier = useUpdateSupplier();

  const suppliers = data?.data?.data ?? [];
  const meta = data?.data?.meta;

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  const openCreate = () => {
    setEditing(null);
    reset({ name: '', phone: '', email: '', address: '', contactPerson: '', taxCode: '', note: '' });
    setDialogOpen(true);
  };

  const openEdit = (s: Supplier) => {
    setEditing(s);
    reset({
      name: s.name,
      phone: s.phone ?? '',
      email: s.email ?? '',
      address: s.address ?? '',
      contactPerson: s.contactPerson ?? '',
      taxCode: s.taxCode ?? '',
      note: s.note ?? '',
    });
    setDialogOpen(true);
  };

  const onSubmit = async (values: FormValues) => {
    try {
      const payload = { ...values, email: values.email || undefined };
      if (editing) {
        await updateSupplier.mutateAsync({ id: editing.id, data: payload });
        toast.success('Cập nhật nhà cung cấp thành công!');
      } else {
        await createSupplier.mutateAsync(payload);
        toast.success('Tạo nhà cung cấp thành công!');
      }
      setDialogOpen(false);
    } catch {
      toast.error('Có lỗi xảy ra');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Nhà cung cấp</h1>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4 mr-2" />
          Thêm mới
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Tìm tên, SĐT..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pl-9"
            />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="pb-3 pr-4 font-medium">Mã NCC</th>
                    <th className="pb-3 pr-4 font-medium">Tên NCC</th>
                    <th className="pb-3 pr-4 font-medium">SĐT</th>
                    <th className="pb-3 pr-4 font-medium">Người liên hệ</th>
                    <th className="pb-3 pr-4 font-medium text-right">Nợ hiện tại</th>
                    <th className="pb-3 font-medium text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {suppliers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-muted-foreground">Không có nhà cung cấp nào</td>
                    </tr>
                  ) : suppliers.map((s: Supplier) => (
                    <tr key={s.id} className="hover:bg-muted">
                      <td className="py-3 pr-4 font-mono text-xs text-muted-foreground">{s.code}</td>
                      <td className="py-3 pr-4 font-medium">{s.name}</td>
                      <td className="py-3 pr-4 text-muted-foreground">{s.phone ?? '—'}</td>
                      <td className="py-3 pr-4 text-muted-foreground">{s.contactPerson ?? '—'}</td>
                      <td className="py-3 pr-4 text-right">
                        <span className={s.currentDebt > 0 ? 'text-red-600 font-medium' : 'text-muted-foreground'}>
                          {formatCurrency(s.currentDebt)}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Link href={`/suppliers/${s.id}`}>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <Eye className="w-3.5 h-3.5" />
                            </Button>
                          </Link>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(s)}>
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-between mt-4 pt-4 border-t">
              <p className="text-sm text-muted-foreground">Tổng {meta.total} nhà cung cấp</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Trước</Button>
                <span className="flex items-center text-sm px-2">{page} / {meta.totalPages}</span>
                <Button variant="outline" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage(p => p + 1)}>Sau</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Chỉnh sửa nhà cung cấp' : 'Thêm nhà cung cấp mới'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2 col-span-2">
                <Label>Tên nhà cung cấp *</Label>
                <Input {...register('name')} placeholder="Tên NCC" />
                {errors.name && <p className="text-sm text-red-500">{errors.name.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Số điện thoại</Label>
                <Input {...register('phone')} placeholder="0xxx xxx xxx" />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input {...register('email')} type="email" placeholder="email@ncc.com" />
                {errors.email && <p className="text-sm text-red-500">{errors.email.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Người liên hệ</Label>
                <Input {...register('contactPerson')} placeholder="Họ và tên" />
              </div>
              <div className="space-y-2">
                <Label>Mã số thuế</Label>
                <Input {...register('taxCode')} placeholder="MST" />
              </div>
              <div className="space-y-2 col-span-2">
                <Label>Địa chỉ</Label>
                <Input {...register('address')} placeholder="Địa chỉ" />
              </div>
              <div className="space-y-2 col-span-2">
                <Label>Ghi chú</Label>
                <Textarea {...register('note')} rows={2} placeholder="Ghi chú" />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Huỷ</Button>
              <Button type="submit" disabled={createSupplier.isPending || updateSupplier.isPending}>
                {editing ? 'Lưu thay đổi' : 'Tạo nhà cung cấp'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
