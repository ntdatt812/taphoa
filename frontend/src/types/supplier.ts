export interface Supplier {
  id: string;
  code: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  contactPerson?: string;
  taxCode?: string;
  currentDebt: number;
  note?: string;
  isActive: boolean;
  createdAt: string;
}
