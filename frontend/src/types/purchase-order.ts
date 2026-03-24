import { Supplier } from './supplier';
import { ProductUnit } from './product';

export interface PurchaseOrder {
  id: string;
  code: string;
  supplierId: string;
  supplier?: Supplier;
  status: 'DRAFT' | 'CONFIRMED' | 'RECEIVED' | 'CANCELLED';
  totalAmount: number;
  paidAmount: number;
  debtAmount: number;
  note?: string;
  orderDate: string;
  receivedDate?: string;
  createdBy: string;
  creator?: { fullName: string };
  items?: PurchaseOrderItem[];
  createdAt: string;
}

export interface PurchaseOrderItem {
  id: string;
  productId: string;
  product?: { name: string; sku: string; baseUnit: string };
  productUnitId: string;
  productUnit?: ProductUnit;
  unitName: string;
  conversionRate: number;
  quantity: number;
  unitPrice: number;
  baseQuantity: number;
  baseUnitCost: number;
  totalAmount: number;
}
