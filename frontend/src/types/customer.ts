export interface Customer {
  id: string;
  code: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  debtLimit: number;
  currentDebt: number;
  discountPercent: number;
  note?: string;
  isActive: boolean;
  createdAt: string;
}
