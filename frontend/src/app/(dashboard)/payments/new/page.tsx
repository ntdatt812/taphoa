'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCreatePayment } from '@/hooks/use-payments';
import { useCustomers } from '@/hooks/use-customers';
import { useSuppliers } from '@/hooks/use-suppliers';
import { formatCurrency } from '@/lib/utils';

const schema = z.object({
  partyType: z.enum(['CUSTOMER', 'SUPPLIER']),
  partyId: z.string().min(1, 'Chọn khách hàng / nhà cung cấp'),
  paymentType: z.enum(['PAYMENT_IN', 'PAYMENT_OUT']),
  amount: z.coerce.number().min(1, 'Số tiền phải > 0'),
  paymentMethod: z.enum(['CASH', 'TRANSFER']),
  paymentDate: z.string().optional(),
  note: z.string().optional(),
});
type FormValues = z.infer<typeof schema>;

function PaymentNewPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const createPayment = useCreatePayment();

  const initPartyType = (searchParams.get('partyType') as 'CUSTOMER' | 'SUPPLIER') || 'CUSTOMER';
  const initPartyId = searchParams.get('partyId') || '';

  const [partyType, setPartyType] = useState<'CUSTOMER' | 'SUPPLIER'>(initPartyType);
  const [selectedPartyId, setSelectedPartyId] = useState(initPartyId);

  const { data: custData } = useCustomers({ limit: 100 });
  const { data: suppData } = useSuppliers({ limit: 100 });

  const customers = custData?.data?.data ?? [];
  const suppliers = suppData?.data?.data ?? [];

  const parties = partyType === 'CUSTOMER' ? customers : suppliers;
  const selectedParty = parties.find((p: any) => p.id === selectedPartyId) as any;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      partyType: initPartyType,
      partyId: initPartyId,
      paymentType: initPartyType === 'CUSTOMER' ? 'PAYMENT_IN' : 'PAYMENT_OUT',
      paymentMethod: 'CASH',
      amount: 0,
    },
  });

  useEffect(() => {
    setValue('partyType', partyType);
    setValue('paymentType', partyType === 'CUSTOMER' ? 'PAYMENT_IN' : 'PAYMENT_OUT');
    setValue('partyId', '');
    setSelectedPartyId('');
  }, [partyType, setValue]);

  useEffect(() => {
    if (initPartyId) {
      setValue('partyId', initPartyId);
      setSelectedPartyId(initPartyId);
    }
  }, [initPartyId, setValue]);

  const onSubmit = async (values: FormValues) => {
    try {
      await createPayment.mutateAsync(values);
      toast.success('Tạo phiếu thanh toán thành công!');
      router.push('/debts');
    } catch {
      toast.error('Có lỗi xảy ra khi tạo thanh toán');
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/debts">
          <Button variant="ghost" size="icon"><ArrowLeft className="w-4 h-4" /></Button>
        </Link>
        <h1 className="text-2xl font-bold text-foreground">Tạo phiếu thanh toán</h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardHeader><CardTitle>Thông tin thanh toán</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Loại đối tượng</Label>
              <Select
                value={partyType}
                onValueChange={(v: 'CUSTOMER' | 'SUPPLIER') => setPartyType(v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CUSTOMER">Khách hàng (Thu tiền)</SelectItem>
                  <SelectItem value="SUPPLIER">Nhà cung cấp (Trả tiền)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>{partyType === 'CUSTOMER' ? 'Khách hàng' : 'Nhà cung cấp'} *</Label>
              <Select
                value={selectedPartyId}
                onValueChange={(v) => {
                  setSelectedPartyId(v);
                  setValue('partyId', v);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder={`Chọn ${partyType === 'CUSTOMER' ? 'khách hàng' : 'nhà cung cấp'}`} />
                </SelectTrigger>
                <SelectContent>
                  {parties.map((p: any) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name} {p.phone ? `(${p.phone})` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.partyId && <p className="text-sm text-red-500">{errors.partyId.message}</p>}
            </div>

            {selectedParty && (
              <div className="bg-muted rounded-lg p-3 text-sm">
                <p className="text-muted-foreground">Nợ hiện tại</p>
                <p className={`text-xl font-bold ${selectedParty.currentDebt > 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {formatCurrency(selectedParty.currentDebt)}
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Số tiền *</Label>
                <Input
                  type="number"
                  {...register('amount')}
                  placeholder="0"
                  min={1}
                />
                {errors.amount && <p className="text-sm text-red-500">{errors.amount.message}</p>}
              </div>

              <div className="space-y-2">
                <Label>Phương thức</Label>
                <Select defaultValue="CASH" onValueChange={(v: 'CASH' | 'TRANSFER') => setValue('paymentMethod', v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CASH">Tiền mặt</SelectItem>
                    <SelectItem value="TRANSFER">Chuyển khoản</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Ngày thanh toán</Label>
              <Input type="date" {...register('paymentDate')} />
            </div>

            <div className="space-y-2">
              <Label>Ghi chú</Label>
              <Textarea {...register('note')} rows={2} placeholder="Ghi chú thanh toán" />
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-3 justify-end">
          <Link href="/debts">
            <Button type="button" variant="outline">Huỷ</Button>
          </Link>
          <Button type="submit" disabled={createPayment.isPending}>
            {createPayment.isPending ? 'Đang xử lý...' : 'Tạo phiếu thanh toán'}
          </Button>
        </div>
      </form>
    </div>
  );
}

export default function PaymentNewPage() {
  return (
    <Suspense fallback={<div className="p-6">Đang tải...</div>}>
      <PaymentNewPageContent />
    </Suspense>
  );
}
