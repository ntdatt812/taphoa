import { Customer } from './customer';
import { ProductUnit } from './product';

export interface Sale {
  id: string;
  code: string;
  customerId?: string;
  customer?: Customer;
  status: 'COMPLETED' | 'RETURNED' | 'CANCELLED';
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  paidAmount: number;
  debtAmount: number;
  paymentMethod: 'CASH' | 'TRANSFER' | 'MIXED';
  totalCost: number;
  profit: number;
  note?: string;
  soldAt: string;
  createdBy: string;
  creator?: { fullName: string };
  items?: SaleItem[];
  createdAt: string;
}

export interface SaleItem {
  id: string;
  productId: string;
  product?: { name: string; sku: string; baseUnit: string };
  productUnitId: string;
  productUnit?: ProductUnit;
  unitName: string;
  conversionRate: number;
  quantity: number;
  unitPrice: number;
  discount: number;
  baseQuantity: number;
  costPriceSnapshot: number;
  totalCost: number;
  totalAmount: number;
  profit: number;
}
