'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const VN_BANKS = [
  { id: 'VCB', name: 'Vietcombank (VCB)' },
  { id: 'TCB', name: 'Techcombank (TCB)' },
  { id: 'MB', name: 'MBBank (MB)' },
  { id: 'ACB', name: 'ACB' },
  { id: 'VPB', name: 'VPBank (VPB)' },
  { id: 'BIDV', name: 'BIDV' },
  { id: 'CTG', name: 'Vietinbank (CTG)' },
  { id: 'TPB', name: 'TPBank (TPB)' },
  { id: 'MSB', name: 'Maritime Bank (MSB)' },
  { id: 'STB', name: 'Sacombank (STB)' },
  { id: 'SHB', name: 'SHBank (SHB)' },
  { id: 'EXIM', name: 'Eximbank (EXIM)' },
];

const schema = z.object({
  bankId: z.string().min(1, 'Vui lòng chọn ngân hàng'),
  accountNo: z.string().min(1, 'Số tài khoản không được để trống'),
  accountName: z.string().min(1, 'Tên chủ tài khoản không được để trống'),
});

type FormValues = z.infer<typeof schema>;

const LS_KEY = 'bankSettings';

export function BankSettings() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { bankId: '', accountNo: '', accountName: '' },
  });

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) reset(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, [reset]);

  const onSubmit = (values: FormValues) => {
    localStorage.setItem(LS_KEY, JSON.stringify(values));
    reset(values);
    toast.success('Đã lưu thông tin ngân hàng!');
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Thông tin ngân hàng (VietQR)</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="bankId">Ngân hàng</Label>
            <select
              id="bankId"
              {...register('bankId')}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="">-- Chọn ngân hàng --</option>
              {VN_BANKS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            {errors.bankId && <p className="text-sm text-red-500">{errors.bankId.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="accountNo">Số tài khoản</Label>
            <Input
              id="accountNo"
              {...register('accountNo')}
              placeholder="Nhập số tài khoản"
            />
            {errors.accountNo && (
              <p className="text-sm text-red-500">{errors.accountNo.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="accountName">Tên chủ tài khoản</Label>
            <Input
              id="accountName"
              {...register('accountName')}
              placeholder="Nhập tên chủ tài khoản (in hoa)"
            />
            {errors.accountName && (
              <p className="text-sm text-red-500">{errors.accountName.message}</p>
            )}
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={!isDirty}>
              Lưu thông tin ngân hàng
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
