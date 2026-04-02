import { Injectable } from '@nestjs/common';
import { PartyType, PaymentMethod, PurchaseOrderStatus } from '@prisma/client';
import { Response } from 'express';
import { PrismaService } from '../../prisma/prisma.service';
import { exportToExcel } from '../../common/utils/excel-export';

export interface JournalEntry {
  date: string;
  code: string;
  description: string;
  debit_account: string;
  credit_account: string;
  amount: number;
}

export interface DebtAgingGroup {
  name: string;
  code: string;
  type: 'customer' | 'supplier';
  total: number;
  current: number;
  days1to30: number;
  days31to60: number;
  days61to90: number;
  daysOver90: number;
}

@Injectable()
export class AccountingService {
  constructor(private readonly prisma: PrismaService) {}

  async getSalesJournal(dateFrom?: string, dateTo?: string): Promise<JournalEntry[]> {
    const where: Record<string, unknown> = { status: 'COMPLETED' };
    if (dateFrom || dateTo) {
      where.soldAt = {
        ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
        ...(dateTo ? { lte: new Date(dateTo) } : {}),
      };
    }

    const sales = await this.prisma.sale.findMany({
      where,
      orderBy: { soldAt: 'asc' },
    });

    const entries: JournalEntry[] = [];

    for (const sale of sales) {
      const date = sale.soldAt.toISOString().slice(0, 10);
      const amount = Number(sale.totalAmount);
      const cost = Number(sale.totalCost);

      // Revenue entry
      const debitAccount =
        sale.paymentMethod === PaymentMethod.TRANSFER ? '1121' : '1111';
      entries.push({
        date,
        code: sale.code,
        description: `Bán hàng ${sale.code}`,
        debit_account: debitAccount,
        credit_account: '5111',
        amount,
      });

      // COGS entry
      if (cost > 0) {
        entries.push({
          date,
          code: sale.code,
          description: `Giá vốn ${sale.code}`,
          debit_account: '6321',
          credit_account: '1561',
          amount: cost,
        });
      }
    }

    return entries;
  }

  async getPurchaseJournal(dateFrom?: string, dateTo?: string): Promise<JournalEntry[]> {
    const where: Record<string, unknown> = {
      status: PurchaseOrderStatus.RECEIVED,
    };
    if (dateFrom || dateTo) {
      where.receivedAt = {
        ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
        ...(dateTo ? { lte: new Date(dateTo) } : {}),
      };
    }

    const orders = await this.prisma.purchaseOrder.findMany({
      where,
      orderBy: { receivedDate: 'asc' },
    });

    return orders.map((po) => ({
      date: (po.receivedDate ?? po.createdAt).toISOString().slice(0, 10),
      code: po.code,
      description: `Nhập hàng ${po.code}`,
      debit_account: '1561',
      credit_account: '331',
      amount: Number(po.totalAmount),
    }));
  }

  async getDebtReport(dateFrom?: string, dateTo?: string): Promise<DebtAgingGroup[]> {
    const refDate = dateTo ? new Date(dateTo) : new Date();

    const [customers, suppliers] = await Promise.all([
      this.prisma.customer.findMany({
        where: { currentDebt: { gt: 0 } },
      }),
      this.prisma.supplier.findMany({
        where: { currentDebt: { gt: 0 } },
      }),
    ]);

    // Fetch all debt transactions for customers/suppliers with remaining debt
    const customerIds = customers.map((c) => c.id);
    const supplierIds = suppliers.map((s) => s.id);

    const [customerDebts, supplierDebts] = await Promise.all([
      customerIds.length > 0
        ? this.prisma.debtTransaction.findMany({
            where: {
              partyType: 'CUSTOMER',
              partyId: { in: customerIds },
              amount: { gt: 0 },
            },
            orderBy: { createdAt: 'asc' },
          })
        : Promise.resolve([]),
      supplierIds.length > 0
        ? this.prisma.debtTransaction.findMany({
            where: {
              partyType: 'SUPPLIER',
              partyId: { in: supplierIds },
              amount: { gt: 0 },
            },
            orderBy: { createdAt: 'asc' },
          })
        : Promise.resolve([]),
    ]);

    const bucketDays = (createdAt: Date, amount: number) => {
      const days = Math.floor(
        (refDate.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24),
      );
      if (days <= 0) return { current: amount, d30: 0, d60: 0, d90: 0, over90: 0 };
      if (days <= 30) return { current: 0, d30: amount, d60: 0, d90: 0, over90: 0 };
      if (days <= 60) return { current: 0, d30: 0, d60: amount, d90: 0, over90: 0 };
      if (days <= 90) return { current: 0, d30: 0, d60: 0, d90: amount, over90: 0 };
      return { current: 0, d30: 0, d60: 0, d90: 0, over90: amount };
    };

    const result: DebtAgingGroup[] = [];

    for (const c of customers) {
      let cur = 0, d30 = 0, d60 = 0, d90 = 0, over = 0;
      for (const d of customerDebts.filter((x) => x.partyId === c.id)) {
        const b = bucketDays(d.createdAt, Number(d.amount));
        cur += b.current; d30 += b.d30; d60 += b.d60; d90 += b.d90; over += b.over90;
      }
      result.push({
        name: c.name,
        code: c.code,
        type: 'customer',
        total: Number(c.currentDebt),
        current: cur,
        days1to30: d30,
        days31to60: d60,
        days61to90: d90,
        daysOver90: over,
      });
    }

    for (const s of suppliers) {
      let cur = 0, d30 = 0, d60 = 0, d90 = 0, over = 0;
      for (const d of supplierDebts.filter((x) => x.partyId === s.id)) {
        const b = bucketDays(d.createdAt, Number(d.amount));
        cur += b.current; d30 += b.d30; d60 += b.d60; d90 += b.d90; over += b.over90;
      }
      result.push({
        name: s.name,
        code: s.code,
        type: 'supplier',
        total: Number(s.currentDebt),
        current: cur,
        days1to30: d30,
        days31to60: d60,
        days61to90: d90,
        daysOver90: over,
      });
    }

    return result;
  }

  async exportAccountingExcel(
    type: 'sales' | 'purchases' | 'debt-aging',
    dateFrom: string,
    dateTo: string,
    res: Response,
  ): Promise<void> {
    if (type === 'sales') {
      const data = await this.getSalesJournal(dateFrom, dateTo);
      await exportToExcel(res, 'so-ban-hang', [
        {
          name: 'Sổ bán hàng',
          columns: [
            { header: 'Ngày', key: 'date', width: 12 },
            { header: 'Mã HĐ', key: 'code', width: 18 },
            { header: 'Diễn giải', key: 'description', width: 30 },
            { header: 'TK Nợ', key: 'debit_account', width: 10 },
            { header: 'TK Có', key: 'credit_account', width: 10 },
            { header: 'Số tiền', key: 'amount', width: 18 },
          ],
          rows: data,
        },
      ]);
    } else if (type === 'purchases') {
      const data = await this.getPurchaseJournal(dateFrom, dateTo);
      await exportToExcel(res, 'so-mua-hang', [
        {
          name: 'Sổ mua hàng',
          columns: [
            { header: 'Ngày', key: 'date', width: 12 },
            { header: 'Mã ĐN', key: 'code', width: 18 },
            { header: 'Diễn giải', key: 'description', width: 30 },
            { header: 'TK Nợ', key: 'debit_account', width: 10 },
            { header: 'TK Có', key: 'credit_account', width: 10 },
            { header: 'Số tiền', key: 'amount', width: 18 },
          ],
          rows: data,
        },
      ]);
    } else {
      const data = await this.getDebtReport(dateFrom, dateTo);
      await exportToExcel(res, 'phan-tich-tuoi-no', [
        {
          name: 'Phân tích tuổi nợ',
          columns: [
            { header: 'Mã', key: 'code', width: 12 },
            { header: 'Tên', key: 'name', width: 25 },
            { header: 'Loại', key: 'type', width: 12 },
            { header: 'Tổng nợ', key: 'total', width: 16 },
            { header: 'Hiện tại', key: 'current', width: 14 },
            { header: '1-30 ngày', key: 'days1to30', width: 14 },
            { header: '31-60 ngày', key: 'days31to60', width: 14 },
            { header: '61-90 ngày', key: 'days61to90', width: 14 },
            { header: '>90 ngày', key: 'daysOver90', width: 14 },
          ],
          rows: data.map((d) => ({ ...d, type: d.type === 'customer' ? 'Khách hàng' : 'NCC' })),
        },
      ]);
    }
  }
}
