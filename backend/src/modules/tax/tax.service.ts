import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class TaxService {
  private readonly VAT_RATE = 0.08; // 8% VAT Vietnam

  constructor(private readonly prisma: PrismaService) {}

  calculateVAT(amount: number): { amountBeforeVAT: number; vatAmount: number; totalWithVAT: number } {
    const amountBeforeVAT = amount / (1 + this.VAT_RATE);
    const vatAmount = amount - amountBeforeVAT;
    return {
      amountBeforeVAT: Math.round(amountBeforeVAT),
      vatAmount: Math.round(vatAmount),
      totalWithVAT: amount,
    };
  }

  async getVATReport(dateFrom?: string, dateTo?: string) {
    const sales = await this.prisma.sale.findMany({
      where: {
        status: 'COMPLETED',
        soldAt: {
          ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
          ...(dateTo ? { lte: new Date(dateTo) } : {}),
        },
      },
    });

    const totalSales = sales.reduce((sum, s) => sum + Number(s.totalAmount), 0);
    const outputVAT = this.calculateVAT(totalSales);

    const purchases = await this.prisma.purchaseOrder.findMany({
      where: {
        status: 'RECEIVED',
        receivedDate: {
          ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
          ...(dateTo ? { lte: new Date(dateTo) } : {}),
        },
      },
    });

    const totalPurchases = purchases.reduce((sum, p) => sum + Number(p.totalAmount), 0);
    const inputVAT = this.calculateVAT(totalPurchases);

    return {
      outputVAT,
      inputVAT,
      vatPayable: outputVAT.vatAmount - inputVAT.vatAmount,
      period: { dateFrom, dateTo },
    };
  }

  async getVATReportByMonth(dateFrom?: string, dateTo?: string) {
    const dateFromVal = dateFrom ? new Date(dateFrom) : new Date(new Date().setMonth(new Date().getMonth() - 6));
    const dateToVal = dateTo ? new Date(dateTo) : new Date();

    const salesRows = await this.prisma.$queryRawUnsafe<Array<{ month: string; total: string }>>(
      `SELECT TO_CHAR(sold_at, 'YYYY-MM') AS month, SUM(total_amount)::text AS total
       FROM sales
       WHERE status = 'COMPLETED' AND sold_at >= $1 AND sold_at <= $2
       GROUP BY 1 ORDER BY 1`,
      dateFromVal,
      dateToVal,
    );

    const purchaseRows = await this.prisma.$queryRawUnsafe<Array<{ month: string; total: string }>>(
      `SELECT TO_CHAR(received_date, 'YYYY-MM') AS month, SUM(total_amount)::text AS total
       FROM purchase_orders
       WHERE status = 'RECEIVED' AND received_date >= $1 AND received_date <= $2
       GROUP BY 1 ORDER BY 1`,
      dateFromVal,
      dateToVal,
    );

    const salesByMonth = new Map(salesRows.map((r) => [r.month, Number(r.total)]));
    const purchasesByMonth = new Map(purchaseRows.map((r) => [r.month, Number(r.total)]));

    const allMonths = Array.from(new Set([...salesByMonth.keys(), ...purchasesByMonth.keys()])).sort();

    return allMonths.map((month) => {
      const salesTotal = salesByMonth.get(month) ?? 0;
      const purchasesTotal = purchasesByMonth.get(month) ?? 0;
      const outputVAT = this.calculateVAT(salesTotal);
      const inputVAT = this.calculateVAT(purchasesTotal);
      return {
        month,
        salesTotal,
        outputVAT: outputVAT.vatAmount,
        purchasesTotal,
        inputVAT: inputVAT.vatAmount,
        vatPayable: outputVAT.vatAmount - inputVAT.vatAmount,
      };
    });
  }
}
