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
  shopName: z.string().min(1, 'Tên cửa hàng không được để trống'),
  shopAddress: z.string().optional(),
  shopPhone: z.string().optional(),
  shopEmail: z.string().email('Email không hợp lệ').optional().or(z.literal('')),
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
        shopName: settings.shopName,
        shopAddress: settings.shopAddress ?? '',
        shopPhone: settings.shopPhone ?? '',
        shopEmail: settings.shopEmail ?? '',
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
      shopEmail: values.shopEmail || undefined,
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
              <Label htmlFor="shopName">Tên cửa hàng *</Label>
              <Input id="shopName" {...register('shopName')} placeholder="Tên cửa hàng" />
              {errors.shopName && <p className="text-sm text-red-500">{errors.shopName.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="shopAddress">Địa chỉ</Label>
              <Input id="shopAddress" {...register('shopAddress')} placeholder="Địa chỉ cửa hàng" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="shopPhone">Số điện thoại</Label>
                <Input id="shopPhone" {...register('shopPhone')} placeholder="0xxx xxx xxx" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="shopEmail">Email</Label>
                <Input id="shopEmail" {...register('shopEmail')} type="email" placeholder="email@store.com" />
                {errors.shopEmail && <p className="text-sm text-red-500">{errors.shopEmail.message}</p>}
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
