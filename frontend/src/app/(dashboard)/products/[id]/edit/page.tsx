'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Plus, Trash2, ArrowLeft, History } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  useProduct,
  useUpdateProduct,
  useAddUnit,
  useUpdateUnit,
  useRemoveUnit,
} from '@/hooks/use-products';
import { useCategories } from '@/hooks/use-categories';
import { usePriceHistory } from '@/hooks/use-price-history';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import { ProductUnit } from '@/types';

const unitSchema = z.object({
  id: z.string().optional(),
  unitName: z.string().min(1, 'Tên đơn vị không được để trống'),
  conversionRate: z.coerce.number().min(1, 'Tỷ lệ quy đổi >= 1'),
  salePrice: z.coerce.number().min(0, 'Giá bán >= 0'),
  barcode: z.string().optional(),
  isDefault: z.boolean().default(false),
  sortOrder: z.coerce.number().min(0).default(0),
  _toDelete: z.boolean().optional(),
});

const schema = z.object({
  sku: z.string().min(1, 'Mã SKU không được để trống'),
  barcode: z.string().optional(),
  name: z.string().min(1, 'Tên sản phẩm không được để trống'),
  description: z.string().optional(),
  categoryId: z.string().optional(),
  baseUnit: z.string().min(1, 'Đơn vị cơ bản không được để trống'),
  minStock: z.coerce.number().min(0).default(0),
  maxStock: z.coerce.number().min(0).optional(),
  units: z.array(unitSchema),
});

type FormValues = z.infer<typeof schema>;

interface PriceHistoryDialogProps {
  productId: string;
  unitId: string;
  unitName: string;
  open: boolean;
  onClose: () => void;
}

function PriceHistoryDialog({ productId, unitId, unitName, open, onClose }: PriceHistoryDialogProps) {
  const { data, isLoading } = usePriceHistory(productId, unitId);
  const entries = data?.data ?? [];

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Lịch sử giá — {unitName}</DialogTitle>
        </DialogHeader>
        {isLoading ? (
          <div className="space-y-2 py-4">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        ) : entries.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">Chưa có lịch sử thay đổi giá</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="pb-2 pr-3 font-medium">Ngày</th>
                  <th className="pb-2 pr-3 font-medium text-right">Giá cũ</th>
                  <th className="pb-2 pr-3 font-medium text-right">Giá mới</th>
                  <th className="pb-2 font-medium">Người thay đổi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {entries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-muted">
                    <td className="py-2 pr-3 text-muted-foreground whitespace-nowrap">{formatDateTime(entry.changedAt)}</td>
                    <td className="py-2 pr-3 text-right tabular-nums text-muted-foreground">{formatCurrency(entry.oldPrice)}</td>
                    <td className="py-2 pr-3 text-right tabular-nums font-medium text-green-600">{formatCurrency(entry.newPrice)}</td>
                    <td className="py-2 text-foreground">{entry.user?.fullName ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function ProductEditPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, isLoading } = useProduct(id);
  const { data: catData } = useCategories();
  const updateProduct = useUpdateProduct();
  const addUnit = useAddUnit();
  const updateUnit = useUpdateUnit();
  const removeUnit = useRemoveUnit();

  const categories = catData?.data ?? [];
  const product = data?.data;

  const [priceHistoryUnit, setPriceHistoryUnit] = useState<{ unitId: string; unitName: string } | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'units' });

  useEffect(() => {
    if (product) {
      reset({
        sku: product.sku,
        barcode: product.barcode ?? '',
        name: product.name,
        description: product.description ?? '',
        categoryId: product.categoryId ?? '',
        baseUnit: product.baseUnit,
        minStock: product.minStock,
        maxStock: product.maxStock,
        units: product.units?.map(u => ({
          id: u.id,
          unitName: u.unitName,
          conversionRate: u.conversionRate,
          salePrice: u.salePrice,
          barcode: u.barcode ?? '',
          isDefault: u.isDefault,
          sortOrder: u.sortOrder,
        })) ?? [],
      });
    }
  }, [product, reset]);

  const onSubmit = async (values: FormValues) => {
    try {
      const { units, ...productData } = values;
      await updateProduct.mutateAsync({
        id,
        data: { ...productData, categoryId: productData.categoryId || undefined },
      });

      // Handle units
      const originalUnitIds = new Set(product?.units?.map(u => u.id) ?? []);
      const currentUnitIds = new Set(units.filter(u => u.id).map(u => u.id!));

      // Remove deleted units
      for (const origId of Array.from(originalUnitIds)) {
        if (!currentUnitIds.has(origId)) {
          await removeUnit.mutateAsync({ productId: id, unitId: origId });
        }
      }

      // Add or update units
      for (const unit of units) {
        const { id: unitId, _toDelete, ...unitData } = unit;
        if (unitId && originalUnitIds.has(unitId)) {
          await updateUnit.mutateAsync({ productId: id, unitId, data: unitData });
        } else if (!unitId) {
          await addUnit.mutateAsync({ productId: id, data: unitData });
        }
      }

      toast.success('Cập nhật sản phẩm thành công!');
      router.push('/products');
    } catch {
      toast.error('Có lỗi xảy ra khi cập nhật sản phẩm');
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        Không tìm thấy sản phẩm
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/products">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <h1 className="text-2xl font-bold text-foreground">Chỉnh sửa sản phẩm</h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Thông tin cơ bản</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="sku">Mã SKU *</Label>
              <Input id="sku" {...register('sku')} />
              {errors.sku && <p className="text-sm text-red-500">{errors.sku.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="barcode">Mã vạch</Label>
              <Input id="barcode" {...register('barcode')} />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="name">Tên sản phẩm *</Label>
              <Input id="name" {...register('name')} />
              {errors.name && <p className="text-sm text-red-500">{errors.name.message}</p>}
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="description">Mô tả</Label>
              <Textarea id="description" {...register('description')} rows={3} />
            </div>

            <div className="space-y-2">
              <Label>Danh mục</Label>
              <Select
                value={product.categoryId ?? ''}
                onValueChange={(v) => setValue('categoryId', v === 'none' ? '' : v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn danh mục" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Không có danh mục</SelectItem>
                  {(Array.isArray(categories) ? categories : []).map((c: any) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="baseUnit">Đơn vị cơ bản *</Label>
              <Input id="baseUnit" {...register('baseUnit')} />
              {errors.baseUnit && <p className="text-sm text-red-500">{errors.baseUnit.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="minStock">Tồn kho tối thiểu</Label>
              <Input id="minStock" type="number" {...register('minStock')} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="maxStock">Tồn kho tối đa</Label>
              <Input id="maxStock" type="number" {...register('maxStock')} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Đơn vị bán hàng</CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => append({ unitName: '', conversionRate: 1, salePrice: 0, isDefault: false, sortOrder: fields.length })}
            >
              <Plus className="w-4 h-4 mr-1" />
              Thêm đơn vị
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {fields.map((field, index) => {
              // Use product.units[index].id to get the saved DB unit id
              // (units are loaded in the same order via reset())
              const savedUnitId = product.units?.[index]?.id;
              const savedUnitName = product.units?.[index]?.unitName ?? `Đơn vị #${index + 1}`;
              return (
                <div key={field.id} className="border rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground">Đơn vị #{index + 1}</span>
                    <div className="flex items-center gap-2">
                      {savedUnitId && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                          onClick={() => setPriceHistoryUnit({ unitId: savedUnitId, unitName: savedUnitName })}
                        >
                          <History className="w-3.5 h-3.5 mr-1" />
                          Lịch sử giá
                        </Button>
                      )}
                      <label className="flex items-center gap-2 text-sm cursor-pointer">
                        <input type="checkbox" {...register(`units.${index}.isDefault`)} className="rounded" />
                        Mặc định
                      </label>
                      {fields.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-red-500 hover:text-red-700"
                          onClick={() => remove(index)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Tên đơn vị *</Label>
                      <Input {...register(`units.${index}.unitName`)} className="h-9" />
                      {errors.units?.[index]?.unitName && (
                        <p className="text-xs text-red-500">{errors.units[index]?.unitName?.message}</p>
                      )}
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Tỷ lệ quy đổi</Label>
                      <Input type="number" {...register(`units.${index}.conversionRate`)} className="h-9" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Giá bán</Label>
                      <Input type="number" {...register(`units.${index}.salePrice`)} className="h-9" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Barcode</Label>
                      <Input {...register(`units.${index}.barcode`)} className="h-9" />
                    </div>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <div className="flex gap-3 justify-end">
          <Link href="/products">
            <Button type="button" variant="outline">Huỷ</Button>
          </Link>
          <Button type="submit" disabled={isSubmitting || updateProduct.isPending}>
            {updateProduct.isPending ? 'Đang lưu...' : 'Lưu thay đổi'}
          </Button>
        </div>
      </form>

      {priceHistoryUnit && (
        <PriceHistoryDialog
          productId={id}
          unitId={priceHistoryUnit.unitId}
          unitName={priceHistoryUnit.unitName}
          open={!!priceHistoryUnit}
          onClose={() => setPriceHistoryUnit(null)}
        />
      )}
    </div>
  );
}
