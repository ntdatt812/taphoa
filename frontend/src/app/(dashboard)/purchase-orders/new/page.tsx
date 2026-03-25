'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Plus, Trash2, ArrowLeft, Search } from 'lucide-react';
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
import { useCreatePO } from '@/hooks/use-purchase-orders';
import { useSuppliers } from '@/hooks/use-suppliers';
import { useSearchProducts } from '@/hooks/use-products';
import { formatCurrency } from '@/lib/utils';
import { Product } from '@/types';

const itemSchema = z.object({
  productId: z.string().min(1, 'Chọn sản phẩm'),
  productUnitId: z.string().min(1, 'Chọn đơn vị'),
  unitName: z.string().min(1),
  conversionRate: z.coerce.number().min(1),
  quantity: z.coerce.number().min(1, 'Số lượng >= 1'),
  unitPrice: z.coerce.number().min(0, 'Đơn giá >= 0'),
  productName: z.string().optional(),
});

const schema = z.object({
  supplierId: z.string().min(1, 'Chọn nhà cung cấp'),
  orderDate: z.string().optional(),
  note: z.string().optional(),
  paidAmount: z.coerce.number().min(0).default(0),
  items: z.array(itemSchema).min(1, 'Phải có ít nhất 1 sản phẩm'),
});

type FormValues = z.infer<typeof schema>;

export default function PurchaseOrderNewPage() {
  const router = useRouter();
  const createPO = useCreatePO();
  const { data: suppData } = useSuppliers({ limit: 100 });
  const suppliers = suppData?.data?.data ?? [];

  const [productSearch, setProductSearch] = useState('');
  const [activeItemIndex, setActiveItemIndex] = useState<number | null>(null);
  const { data: searchData } = useSearchProducts(productSearch);
  const searchResults: Product[] = searchData?.data ?? [];

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      paidAmount: 0,
      items: [],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });
  const items = watch('items');

  const totalAmount = items.reduce((sum, item) => {
    return sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
  }, 0);

  const selectProduct = (product: Product, index: number) => {
    const defaultUnit = product.units?.find(u => u.isDefault) ?? product.units?.[0];
    if (defaultUnit) {
      setValue(`items.${index}.productId`, product.id);
      setValue(`items.${index}.productUnitId`, defaultUnit.id);
      setValue(`items.${index}.unitName`, defaultUnit.unitName);
      setValue(`items.${index}.conversionRate`, defaultUnit.conversionRate);
      setValue(`items.${index}.productName`, product.name);
    }
    setProductSearch('');
    setActiveItemIndex(null);
  };

  const onSubmit = async (values: FormValues) => {
    try {
      const { paidAmount, ...rest } = values;
      await createPO.mutateAsync({
        ...rest,
        items: rest.items.map(({ productName, ...item }) => item),
      });
      toast.success('Tạo đơn nhập hàng thành công!');
      router.push('/purchase-orders');
    } catch {
      toast.error('Có lỗi xảy ra khi tạo đơn nhập hàng');
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/purchase-orders">
          <Button variant="ghost" size="icon"><ArrowLeft className="w-4 h-4" /></Button>
        </Link>
        <h1 className="text-2xl font-bold text-foreground">Tạo đơn nhập hàng</h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardHeader><CardTitle>Thông tin đơn hàng</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Nhà cung cấp *</Label>
              <Select onValueChange={(v) => setValue('supplierId', v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn nhà cung cấp" />
                </SelectTrigger>
                <SelectContent>
                  {suppliers.map((s: any) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.supplierId && <p className="text-sm text-red-500">{errors.supplierId.message}</p>}
            </div>

            <div className="space-y-2">
              <Label>Ngày đặt hàng</Label>
              <Input type="date" {...register('orderDate')} />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label>Ghi chú</Label>
              <Textarea {...register('note')} rows={2} placeholder="Ghi chú đơn hàng" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Danh sách sản phẩm</CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => append({ productId: '', productUnitId: '', unitName: '', conversionRate: 1, quantity: 1, unitPrice: 0, productName: '' })}
            >
              <Plus className="w-4 h-4 mr-1" />
              Thêm sản phẩm
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {errors.items?.root && <p className="text-sm text-red-500">{errors.items.root.message}</p>}
            {fields.length === 0 && (
              <p className="text-center py-8 text-muted-foreground">Chưa có sản phẩm nào. Nhấn "Thêm sản phẩm" để bắt đầu.</p>
            )}
            {fields.map((field, index) => {
              const item = items[index];
              const lineTotal = (Number(item?.quantity) || 0) * (Number(item?.unitPrice) || 0);
              return (
                <div key={field.id} className="border rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground">Sản phẩm #{index + 1}</span>
                    <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => remove(index)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>

                  <div className="relative">
                    <Label className="text-xs">Sản phẩm *</Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        placeholder={item?.productName || 'Tìm sản phẩm...'}
                        className="pl-9 h-9"
                        onFocus={() => setActiveItemIndex(index)}
                        onChange={(e) => {
                          setActiveItemIndex(index);
                          setProductSearch(e.target.value);
                        }}
                      />
                    </div>
                    {activeItemIndex === index && searchResults.length > 0 && (
                      <div className="absolute z-10 w-full mt-1 bg-white border rounded-lg shadow-lg max-h-48 overflow-auto">
                        {searchResults.map(p => (
                          <button
                            key={p.id}
                            type="button"
                            className="w-full text-left px-3 py-2 hover:bg-muted text-sm"
                            onClick={() => selectProduct(p, index)}
                          >
                            <span className="font-mono text-xs text-muted-foreground mr-2">{p.sku}</span>
                            {p.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Đơn vị</Label>
                      <Input {...register(`items.${index}.unitName`)} className="h-9" readOnly />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Số lượng *</Label>
                      <Input type="number" {...register(`items.${index}.quantity`)} className="h-9" min={1} />
                      {errors.items?.[index]?.quantity && (
                        <p className="text-xs text-red-500">{errors.items[index]?.quantity?.message}</p>
                      )}
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Đơn giá *</Label>
                      <Input type="number" {...register(`items.${index}.unitPrice`)} className="h-9" min={0} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Thành tiền</Label>
                      <div className="h-9 flex items-center px-3 bg-muted rounded-md text-sm font-medium">
                        {formatCurrency(lineTotal)}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col items-end gap-3 max-w-sm ml-auto">
              <div className="flex justify-between w-full text-sm">
                <span className="text-muted-foreground">Tổng tiền hàng</span>
                <span className="font-bold text-lg">{formatCurrency(totalAmount)}</span>
              </div>
              <div className="flex justify-between w-full items-center gap-4">
                <Label className="text-sm text-muted-foreground shrink-0">Đã thanh toán</Label>
                <Input
                  type="number"
                  {...register('paidAmount')}
                  className="w-40 text-right"
                  min={0}
                  max={totalAmount}
                />
              </div>
              <div className="flex justify-between w-full text-sm border-t pt-3">
                <span className="text-muted-foreground">Còn nợ</span>
                <span className="font-bold text-red-600">
                  {formatCurrency(totalAmount - (Number(watch('paidAmount')) || 0))}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-3 justify-end">
          <Link href="/purchase-orders">
            <Button type="button" variant="outline">Huỷ</Button>
          </Link>
          <Button type="submit" disabled={createPO.isPending}>
            {createPO.isPending ? 'Đang tạo...' : 'Tạo đơn nhập hàng'}
          </Button>
        </div>
      </form>
    </div>
  );
}
