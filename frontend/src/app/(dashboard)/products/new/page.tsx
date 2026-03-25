'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Plus, Trash2, ArrowLeft } from 'lucide-react';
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
import { useCreateProduct } from '@/hooks/use-products';
import { useCategories } from '@/hooks/use-categories';

const unitSchema = z.object({
  unitName: z.string().min(1, 'Tên đơn vị không được để trống'),
  conversionRate: z.coerce.number().min(1, 'Tỷ lệ quy đổi >= 1'),
  salePrice: z.coerce.number().min(0, 'Giá bán >= 0'),
  barcode: z.string().optional(),
  isDefault: z.boolean().default(false),
  sortOrder: z.coerce.number().min(0).default(0),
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
  units: z.array(unitSchema).min(1, 'Phải có ít nhất 1 đơn vị'),
});

type FormValues = z.infer<typeof schema>;

export default function ProductNewPage() {
  const router = useRouter();
  const createProduct = useCreateProduct();
  const { data: catData } = useCategories();
  const categories = catData?.data ?? [];

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      minStock: 0,
      units: [{ unitName: '', conversionRate: 1, salePrice: 0, isDefault: true, sortOrder: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'units' });

  const onSubmit = async (values: FormValues) => {
    try {
      const { units, ...productData } = values;
      const res = await createProduct.mutateAsync({
        ...productData,
        categoryId: productData.categoryId || undefined,
      });
      // Units would be added via addUnit calls after product creation
      // For now the product is created; units management is in edit page
      toast.success('Tạo sản phẩm thành công!');
      router.push('/products');
    } catch {
      toast.error('Có lỗi xảy ra khi tạo sản phẩm');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/products">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <h1 className="text-2xl font-bold text-foreground">Thêm sản phẩm mới</h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Thông tin cơ bản</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="sku">Mã SKU *</Label>
              <Input id="sku" {...register('sku')} placeholder="VD: SP001" />
              {errors.sku && <p className="text-sm text-red-500">{errors.sku.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="barcode">Mã vạch</Label>
              <Input id="barcode" {...register('barcode')} placeholder="Barcode sản phẩm" />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="name">Tên sản phẩm *</Label>
              <Input id="name" {...register('name')} placeholder="Tên sản phẩm" />
              {errors.name && <p className="text-sm text-red-500">{errors.name.message}</p>}
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="description">Mô tả</Label>
              <Textarea id="description" {...register('description')} rows={3} placeholder="Mô tả sản phẩm" />
            </div>

            <div className="space-y-2">
              <Label>Danh mục</Label>
              <Select onValueChange={(v) => setValue('categoryId', v === 'none' ? '' : v)}>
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
              <Input id="baseUnit" {...register('baseUnit')} placeholder="VD: cái, hộp, kg" />
              {errors.baseUnit && <p className="text-sm text-red-500">{errors.baseUnit.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="minStock">Tồn kho tối thiểu</Label>
              <Input id="minStock" type="number" {...register('minStock')} placeholder="0" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="maxStock">Tồn kho tối đa</Label>
              <Input id="maxStock" type="number" {...register('maxStock')} placeholder="Không giới hạn" />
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
              onClick={() => append({ unitName: '', conversionRate: 1, salePrice: 0, isDefault: false, sortOrder: fields.length, barcode: '' })}
            >
              <Plus className="w-4 h-4 mr-1" />
              Thêm đơn vị
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {errors.units?.root && (
              <p className="text-sm text-red-500">{errors.units.root.message}</p>
            )}
            {fields.map((field, index) => (
              <div key={field.id} className="border rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">Đơn vị #{index + 1}</span>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        {...register(`units.${index}.isDefault`)}
                        className="rounded"
                      />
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
                    <Input {...register(`units.${index}.unitName`)} placeholder="VD: cái" className="h-9" />
                    {errors.units?.[index]?.unitName && (
                      <p className="text-xs text-red-500">{errors.units[index]?.unitName?.message}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Tỷ lệ quy đổi *</Label>
                    <Input type="number" {...register(`units.${index}.conversionRate`)} placeholder="1" className="h-9" />
                    {errors.units?.[index]?.conversionRate && (
                      <p className="text-xs text-red-500">{errors.units[index]?.conversionRate?.message}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Giá bán *</Label>
                    <Input type="number" {...register(`units.${index}.salePrice`)} placeholder="0" className="h-9" />
                    {errors.units?.[index]?.salePrice && (
                      <p className="text-xs text-red-500">{errors.units[index]?.salePrice?.message}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Barcode</Label>
                    <Input {...register(`units.${index}.barcode`)} placeholder="Barcode" className="h-9" />
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="flex gap-3 justify-end">
          <Link href="/products">
            <Button type="button" variant="outline">Huỷ</Button>
          </Link>
          <Button type="submit" disabled={isSubmitting || createProduct.isPending}>
            {createProduct.isPending ? 'Đang lưu...' : 'Tạo sản phẩm'}
          </Button>
        </div>
      </form>
    </div>
  );
}
