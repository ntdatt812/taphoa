import { z } from 'zod';

const saleItemSchema = z.object({
  productId: z.string().min(1, 'Sản phẩm không được để trống'),
  productUnitId: z.string().min(1, 'Đơn vị sản phẩm không được để trống'),
  unitName: z.string().min(1),
  conversionRate: z.number().min(1),
  quantity: z.number().min(1, 'Số lượng phải >= 1'),
  unitPrice: z.number().min(0, 'Giá bán phải >= 0'),
  discount: z.number().min(0, 'Chiết khấu phải >= 0').default(0),
});

export const createSaleSchema = z
  .object({
    customerId: z.string().optional(),
    discountAmount: z.number().min(0).default(0),
    paymentMethod: z.enum(['CASH', 'TRANSFER', 'MIXED']),
    paidAmount: z.number().min(0, 'Số tiền thanh toán phải >= 0'),
    note: z.string().optional(),
    items: z
      .array(saleItemSchema)
      .min(1, 'Đơn hàng phải có ít nhất 1 sản phẩm'),
  })
  .superRefine((data, ctx) => {
    // Khách lẻ (không có customerId) không được nợ
    if (!data.customerId) {
      const subtotal = data.items.reduce((sum, item) => {
        const lineTotal = item.unitPrice * item.quantity;
        const lineDiscount = item.discount * item.quantity;
        return sum + lineTotal - lineDiscount;
      }, 0);
      const totalAmount = Math.max(0, subtotal - data.discountAmount);
      if (data.paidAmount < totalAmount) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Khách lẻ không được nợ. Vui lòng nhập đủ số tiền thanh toán.',
          path: ['paidAmount'],
        });
      }
    }
  });

export type CreateSaleFormValues = z.infer<typeof createSaleSchema>;
