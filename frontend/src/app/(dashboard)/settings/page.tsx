'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { settingsService } from '@/services/settings.service';
import { BankSettings } from './bank-settings';

const schema = z.object({
  storeName: z.string().min(1, 'Tên cửa hàng không được để trống'),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email('Email không hợp lệ').optional().or(z.literal('')),
  currency: z.string().default('VND'),
  taxRate: z.coerce.number().min(0).max(100).optional(),
  allowDebt: z.boolean().default(true),
  defaultDebtLimit: z.coerce.number().min(0).default(0),
  receiptFooter: z.string().optional(),
  logoUrl: z.string().url('URL không hợp lệ').optional().or(z.literal('')),
});
type FormValues = z.infer<typeof schema>;

export default function SettingsPage() {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: () => settingsService.get(),
  });

  const updateSettings = useMutation({
    mutationFn: (values: Partial<FormValues>) => settingsService.update(values),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['settings'] });
      toast.success('Cập nhật cài đặt thành công!');
    },
    onError: () => toast.error('Có lỗi xảy ra khi lưu cài đặt'),
  });

  const settings = data?.data;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    if (settings) {
      reset({
        storeName: settings.storeName,
        address: settings.address ?? '',
        phone: settings.phone ?? '',
        email: settings.email ?? '',
        currency: settings.currency,
        taxRate: settings.taxRate,
        allowDebt: settings.allowDebt,
        defaultDebtLimit: settings.defaultDebtLimit,
        receiptFooter: settings.receiptFooter ?? '',
        logoUrl: settings.logoUrl ?? '',
      });
    }
  }, [settings, reset]);

  const onSubmit = (values: FormValues) => {
    const payload = {
      ...values,
      email: values.email || undefined,
      logoUrl: values.logoUrl || undefined,
    };
    updateSettings.mutate(payload);
  };

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-foreground">Cài đặt hệ thống</h1>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardHeader><CardTitle>Thông tin cửa hàng</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="storeName">Tên cửa hàng *</Label>
              <Input id="storeName" {...register('storeName')} placeholder="Tên cửa hàng" />
              {errors.storeName && <p className="text-sm text-red-500">{errors.storeName.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Địa chỉ</Label>
              <Input id="address" {...register('address')} placeholder="Địa chỉ cửa hàng" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Số điện thoại</Label>
                <Input id="phone" {...register('phone')} placeholder="0xxx xxx xxx" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" {...register('email')} type="email" placeholder="email@store.com" />
                {errors.email && <p className="text-sm text-red-500">{errors.email.message}</p>}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="logoUrl">URL Logo</Label>
              <Input id="logoUrl" {...register('logoUrl')} placeholder="https://..." />
              {errors.logoUrl && <p className="text-sm text-red-500">{errors.logoUrl.message}</p>}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Cài đặt kinh doanh</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="currency">Đơn vị tiền tệ</Label>
                <Input id="currency" {...register('currency')} placeholder="VND" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="taxRate">Thuế VAT (%)</Label>
                <Input id="taxRate" type="number" {...register('taxRate')} placeholder="0" min={0} max={100} />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="allowDebt"
                {...register('allowDebt')}
                className="rounded w-4 h-4"
              />
              <Label htmlFor="allowDebt" className="cursor-pointer">Cho phép bán nợ</Label>
            </div>
            <div className="space-y-2">
              <Label htmlFor="defaultDebtLimit">Hạn mức nợ mặc định (VND)</Label>
              <Input id="defaultDebtLimit" type="number" {...register('defaultDebtLimit')} placeholder="0" min={0} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Hoá đơn</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="receiptFooter">Nội dung cuối hoá đơn</Label>
              <Textarea
                id="receiptFooter"
                {...register('receiptFooter')}
                rows={3}
                placeholder="VD: Cảm ơn quý khách đã mua hàng!"
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={updateSettings.isPending || !isDirty}>
            {updateSettings.isPending ? 'Đang lưu...' : 'Lưu cài đặt'}
          </Button>
        </div>
      </form>

      <BankSettings />
    </div>
  );
}
