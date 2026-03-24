import { z } from 'zod';

export const createProductSchema = z.object({
  sku: z.string().min(1, 'Mã SKU không được để trống'),
  barcode: z.string().optional(),
  name: z.string().min(1, 'Tên sản phẩm không được để trống'),
  description: z.string().optional(),
  categoryId: z.string().optional(),
  baseUnit: z.string().min(1, 'Đơn vị cơ bản không được để trống'),
  imageUrl: z.string().url('URL ảnh không hợp lệ').optional().or(z.literal('')),
  minStock: z.number().min(0, 'Tồn kho tối thiểu phải >= 0').default(0),
  maxStock: z.number().min(0, 'Tồn kho tối đa phải >= 0').optional(),
});

export const updateProductSchema = createProductSchema.partial();

export const createProductUnitSchema = z.object({
  unitName: z.string().min(1, 'Tên đơn vị không được để trống'),
  conversionRate: z
    .number()
    .min(1, 'Tỷ lệ quy đổi phải >= 1'),
  barcode: z.string().optional(),
  salePrice: z.number().min(0, 'Giá bán phải >= 0'),
  isDefault: z.boolean().default(false),
  sortOrder: z.number().min(0).default(0),
});

export const updateProductUnitSchema = createProductUnitSchema.partial();

export type CreateProductFormValues = z.infer<typeof createProductSchema>;
export type UpdateProductFormValues = z.infer<typeof updateProductSchema>;
export type CreateProductUnitFormValues = z.infer<typeof createProductUnitSchema>;
export type UpdateProductUnitFormValues = z.infer<typeof updateProductUnitSchema>;
