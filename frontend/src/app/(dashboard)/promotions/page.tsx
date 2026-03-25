'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Plus, Pencil, PowerOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  usePromotions,
  useCreatePromotion,
  useUpdatePromotion,
  useDeactivatePromotion,
} from '@/hooks/use-promotions';
import { formatCurrency, formatDate } from '@/lib/utils';

const schema = z.object({
  name: z.string().min(1, 'Tên không được để trống'),
  type: z.enum(['PERCENTAGE', 'FIXED_AMOUNT', 'BUY_X_GET_Y']),
  value: z.coerce.number().min(0, 'Giá trị phải >= 0'),
  startDate: z.string().min(1, 'Chọn ngày bắt đầu'),
  endDate: z.string().min(1, 'Chọn ngày kết thúc'),
});
type FormValues = z.infer<typeof schema>;

const typeLabels: Record<string, string> = {
  PERCENTAGE: 'Phần trăm',
  FIXED_AMOUNT: 'Giảm tiền',
  BUY_X_GET_Y: 'Mua X tặng Y',
};

const typeBadgeClass: Record<string, string> = {
  PERCENTAGE: 'bg-blue-100 text-blue-700 hover:bg-blue-100',
  FIXED_AMOUNT: 'bg-purple-100 text-purple-700 hover:bg-purple-100',
  BUY_X_GET_Y: 'bg-orange-100 text-orange-700 hover:bg-orange-100',
};

export default function PromotionsPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);

  const { data, isLoading } = usePromotions();
  const createPromotion = useCreatePromotion();
  const updatePromotion = useUpdatePromotion();
  const deactivatePromotion = useDeactivatePromotion();

  const promotions = data?.data?.data ?? data?.data ?? [];

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { type: 'PERCENTAGE', value: 0 },
  });

  const selectedType = watch('type');

  const openCreate = () => {
    setEditing(null);
    reset({ name: '', type: 'PERCENTAGE', value: 0, startDate: '', endDate: '' });
    setDialogOpen(true);
  };

  const openEdit = (p: any) => {
    setEditing(p);
    reset({
      name: p.name,
      type: p.type,
      value: p.value,
      startDate: p.startDate?.slice(0, 10) ?? '',
      endDate: p.endDate?.slice(0, 10) ?? '',
    });
    setDialogOpen(true);
  };

  const onSubmit = async (values: FormValues) => {
    try {
      if (editing) {
        await updatePromotion.mutateAsync({ id: editing.id, data: values });
        toast.success('Cập nhật khuyến mãi thành công!');
      } else {
        await createPromotion.mutateAsync(values);
        toast.success('Tạo khuyến mãi thành công!');
      }
      setDialogOpen(false);
    } catch {
      toast.error('Có lỗi xảy ra');
    }
  };

  const handleDeactivate = async (id: string) => {
    try {
      await deactivatePromotion.mutateAsync(id);
      toast.success('Đã vô hiệu hoá khuyến mãi');
    } catch {
      toast.error('Có lỗi xảy ra');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Khuyến mãi</h1>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4 mr-2" />
          Thêm KM
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-0" />
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="pb-3 pr-4 font-medium">Tên khuyến mãi</th>
                    <th className="pb-3 pr-4 font-medium">Loại</th>
                    <th className="pb-3 pr-4 font-medium text-right">Giá trị</th>
                    <th className="pb-3 pr-4 font-medium">Thời gian</th>
                    <th className="pb-3 pr-4 font-medium">Trạng thái</th>
                    <th className="pb-3 font-medium text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(Array.isArray(promotions) ? promotions : []).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-muted-foreground">
                        Chưa có khuyến mãi nào
                      </td>
                    </tr>
                  ) : (
                    (Array.isArray(promotions) ? promotions : []).map((p: any) => (
                      <tr key={p.id} className="hover:bg-muted">
                        <td className="py-3 pr-4 font-medium">{p.name}</td>
                        <td className="py-3 pr-4">
                          <Badge className={typeBadgeClass[p.type] ?? 'bg-muted text-foreground'}>
                            {typeLabels[p.type] ?? p.type}
                          </Badge>
                        </td>
                        <td className="py-3 pr-4 text-right">
                          {p.type === 'PERCENTAGE'
                            ? `${p.value}%`
                            : p.type === 'FIXED_AMOUNT'
                            ? formatCurrency(p.value)
                            : p.value}
                        </td>
                        <td className="py-3 pr-4 text-muted-foreground text-xs">
                          {p.startDate ? formatDate(p.startDate) : '—'} –{' '}
                          {p.endDate ? formatDate(p.endDate) : '—'}
                        </td>
                        <td className="py-3 pr-4">
                          {p.isActive !== false ? (
                            <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Đang chạy</Badge>
                          ) : (
                            <Badge className="bg-muted text-muted-foreground hover:bg-muted">Tắt</Badge>
                          )}
                        </td>
                        <td className="py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(p)}>
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                            {p.isActive !== false && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-red-500 hover:text-red-700"
                                onClick={() => handleDeactivate(p.id)}
                                disabled={deactivatePromotion.isPending}
                              >
                                <PowerOff className="w-3.5 h-3.5" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Chỉnh sửa khuyến mãi' : 'Thêm khuyến mãi mới'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>Tên khuyến mãi *</Label>
              <Input {...register('name')} placeholder="Tên chương trình" />
              {errors.name && <p className="text-sm text-red-500">{errors.name.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Loại *</Label>
                <Select value={selectedType} onValueChange={(v) => setValue('type', v as any)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn loại" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PERCENTAGE">Phần trăm (%)</SelectItem>
                    <SelectItem value="FIXED_AMOUNT">Giảm tiền (VND)</SelectItem>
                    <SelectItem value="BUY_X_GET_Y">Mua X tặng Y</SelectItem>
                  </SelectContent>
                </Select>
                {errors.type && <p className="text-sm text-red-500">{errors.type.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Giá trị *</Label>
                <Input type="number" min={0} {...register('value')} placeholder="0" />
                {errors.value && <p className="text-sm text-red-500">{errors.value.message}</p>}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Ngày bắt đầu *</Label>
                <Input type="date" {...register('startDate')} />
                {errors.startDate && <p className="text-sm text-red-500">{errors.startDate.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Ngày kết thúc *</Label>
                <Input type="date" {...register('endDate')} />
                {errors.endDate && <p className="text-sm text-red-500">{errors.endDate.message}</p>}
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Huỷ
              </Button>
              <Button type="submit" disabled={createPromotion.isPending || updatePromotion.isPending}>
                {editing ? 'Lưu thay đổi' : 'Tạo khuyến mãi'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
