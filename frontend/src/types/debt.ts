export interface DebtTransaction {
  id: string;
  partyType: 'CUSTOMER' | 'SUPPLIER';
  partyId: string;
  transactionType: string;
  referenceType?: string;
  referenceId?: string;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  note?: string;
  createdBy: string;
  createdAt: string;
}
