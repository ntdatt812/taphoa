export interface Product {
  id: string;
  sku: string;
  barcode?: string;
  name: string;
  slug: string;
  description?: string;
  categoryId?: string;
  category?: Category;
  baseUnit: string;
  imageUrl?: string;
  isActive: boolean;
  minStock: number;
  maxStock?: number;
  units: ProductUnit[];
  inventory?: Inventory;
  createdAt: string;
  updatedAt: string;
}

export interface ProductUnit {
  id: string;
  productId: string;
  unitName: string;
  conversionRate: number;
  barcode?: string;
  salePrice: number;
  isDefault: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface Inventory {
  id: string;
  productId: string;
  quantity: number;
  costPrice: number;
  totalCostValue: number;
}

export interface InventoryTransaction {
  id: string;
  productId: string;
  transactionType: string;
  referenceType: string;
  referenceId: string;
  quantityChange: number;
  unitCost: number;
  quantityBefore: number;
  quantityAfter: number;
  costBefore: number;
  costAfter: number;
  note?: string;
  createdBy: string;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  parentId?: string;
  parent?: Category;
  children?: Category[];
  sortOrder: number;
  isActive: boolean;
  _count?: { products: number };
}
