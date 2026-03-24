export interface Payment {
  id: string;
  code: string;
  partyType: 'CUSTOMER' | 'SUPPLIER';
  partyId: string;
  paymentType: 'PAYMENT_IN' | 'PAYMENT_OUT';
  amount: number;
  paymentMethod: 'CASH' | 'TRANSFER';
  referenceType?: string;
  referenceId?: string;
  note?: string;
  paymentDate: string;
  createdBy: string;
  creator?: { fullName: string };
  createdAt: string;
}
