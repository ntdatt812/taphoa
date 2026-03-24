import { Injectable } from '@nestjs/common';
import { SaleStatus, PaymentType } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '../../prisma/prisma.service';
import { ReportQueryDto } from './dto/report-query.dto';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async getRevenue(params: ReportQueryDto) {
    const { dateFrom, dateTo, groupBy = 'day' } = params;

    const dateFromVal = dateFrom ? new Date(dateFrom) : new Date(new Date().setDate(new Date().getDate() - 30));
    const dateToVal = dateTo ? new Date(dateTo) : new Date();

    let groupExpr: string;
    if (groupBy === 'month') {
      groupExpr = `TO_CHAR(sold_at, 'YYYY-MM')`;
    } else if (groupBy === 'week') {
      groupExpr = `TO_CHAR(DATE_TRUNC('week', sold_at), 'YYYY-MM-DD')`;
    } else {
      groupExpr = `TO_CHAR(sold_at, 'YYYY-MM-DD')`;
    }

    const rows = await this.prisma.$queryRawUnsafe<
      Array<{
        period: string;
        revenue: string;
        cost: string;
        profit: string;
        order_count: string;
      }>
    >(
      `SELECT ${groupExpr} AS period,
              SUM(total_amount)::text AS revenue,
              SUM(total_cost)::text   AS cost,
              SUM(profit)::text       AS profit,
              COUNT(id)::text         AS order_count
       FROM sales
       WHERE status = 'COMPLETED'
         AND sold_at >= $1
         AND sold_at <= $2
       GROUP BY 1
       ORDER BY 1 ASC`,
      dateFromVal,
      dateToVal,
    );

    return rows.map((r) => ({
      period: r.period,
      revenue: new Decimal(r.revenue ?? '0'),
      cost: new Decimal(r.cost ?? '0'),
      profit: new Decimal(r.profit ?? '0'),
      orderCount: parseInt(r.order_count ?? '0', 10),
    }));
  }

  async getProfit(params: ReportQueryDto) {
    const { dateFrom, dateTo } = params;

    const where: Record<string, unknown> = { status: SaleStatus.COMPLETED };
    if (dateFrom || dateTo) {
      where.soldAt = {
        ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
        ...(dateTo ? { lte: new Date(dateTo) } : {}),
      };
    }

    const result = await this.prisma.sale.aggregate({
      where,
      _sum: {
        totalAmount: true,
        totalCost: true,
        profit: true,
      },
      _count: { id: true },
    });

    const totalRevenue = new Decimal(result._sum.totalAmount ?? 0);
    const totalCost = new Decimal(result._sum.totalCost ?? 0);
    const grossProfit = new Decimal(result._sum.profit ?? 0);
    const profitMargin = totalRevenue.isZero()
      ? new Decimal(0)
      : grossProfit.div(totalRevenue).mul(100).toDecimalPlaces(2);

    return {
      totalRevenue,
      totalCost,
      grossProfit,
      profitMargin,
      orderCount: result._count.id,
    };
  }

  async getTopProducts(params: ReportQueryDto) {
    const { dateFrom, dateTo, limit = 10 } = params;

    const dateFromVal = dateFrom ? new Date(dateFrom) : new Date(new Date().setDate(new Date().getDate() - 30));
    const dateToVal = dateTo ? new Date(dateTo) : new Date();

    const rows = await this.prisma.$queryRawUnsafe<
      Array<{
        product_id: string;
        product_name: string;
        sku: string;
        total_quantity_sold: string;
        total_revenue: string;
        total_profit: string;
      }>
    >(
      `SELECT si.product_id,
              p.name         AS product_name,
              p.sku,
              SUM(si.base_quantity)::text  AS total_quantity_sold,
              SUM(si.total_amount)::text   AS total_revenue,
              SUM(si.profit)::text         AS total_profit
       FROM sale_items si
       JOIN products p ON p.id = si.product_id
       JOIN sales s ON s.id = si.sale_id
       WHERE s.status = 'COMPLETED'
         AND s.sold_at >= $1
         AND s.sold_at <= $2
       GROUP BY si.product_id, p.name, p.sku
       ORDER BY SUM(si.total_amount) DESC
       LIMIT $3`,
      dateFromVal,
      dateToVal,
      limit,
    );

    return rows.map((r) => ({
      productId: r.product_id,
      productName: r.product_name,
      sku: r.sku,
      totalQuantitySold: new Decimal(r.total_quantity_sold ?? '0'),
      totalRevenue: new Decimal(r.total_revenue ?? '0'),
      totalProfit: new Decimal(r.total_profit ?? '0'),
    }));
  }

  async getInventoryValue() {
    const aggregate = await this.prisma.inventory.aggregate({
      _sum: {
        quantity: true,
        totalCostValue: true,
      },
      _count: { id: true },
    });

    const top10 = await this.prisma.inventory.findMany({
      orderBy: { totalCostValue: 'desc' },
      take: 10,
      include: {
        product: {
          select: { id: true, name: true, sku: true, baseUnit: true },
        },
      },
    });

    return {
      totalItems: aggregate._count.id,
      totalQuantity: new Decimal(aggregate._sum.quantity ?? 0),
      totalCostValue: new Decimal(aggregate._sum.totalCostValue ?? 0),
      top10ByValue: top10,
    };
  }

  async getDebtSummary() {
    const [customerDebtAgg, supplierDebtAgg] = await Promise.all([
      this.prisma.customer.aggregate({
        where: { currentDebt: { gt: 0 } },
        _sum: { currentDebt: true },
        _count: { id: true },
      }),
      this.prisma.supplier.aggregate({
        where: { currentDebt: { gt: 0 } },
        _sum: { currentDebt: true },
        _count: { id: true },
      }),
    ]);

    const [topDebtors, topCreditors] = await Promise.all([
      this.prisma.customer.findMany({
        where: { currentDebt: { gt: 0 } },
        orderBy: { currentDebt: 'desc' },
        take: 10,
        select: { id: true, name: true, phone: true, currentDebt: true },
      }),
      this.prisma.supplier.findMany({
        where: { currentDebt: { gt: 0 } },
        orderBy: { currentDebt: 'desc' },
        take: 10,
        select: { id: true, name: true, phone: true, currentDebt: true },
      }),
    ]);

    return {
      totalCustomerReceivables: new Decimal(customerDebtAgg._sum.currentDebt ?? 0),
      customerDebtorCount: customerDebtAgg._count.id,
      totalSupplierPayables: new Decimal(supplierDebtAgg._sum.currentDebt ?? 0),
      supplierCreditorCount: supplierDebtAgg._count.id,
      topDebtors,
      topCreditors,
    };
  }

  async getCashflow(params: ReportQueryDto) {
    const { dateFrom, dateTo } = params;

    const dateFromVal = dateFrom ? new Date(dateFrom) : new Date(new Date().setDate(new Date().getDate() - 30));
    const dateToVal = dateTo ? new Date(dateTo) : new Date();

    const [paymentRows, salesCashRows] = await Promise.all([
      this.prisma.$queryRawUnsafe<
        Array<{
          day: string;
          payment_type: string;
          total: string;
        }>
      >(
        `SELECT TO_CHAR(payment_date, 'YYYY-MM-DD') AS day,
                payment_type,
                SUM(amount)::text AS total
         FROM payments
         WHERE payment_date >= $1
           AND payment_date <= $2
         GROUP BY 1, 2
         ORDER BY 1 ASC`,
        dateFromVal,
        dateToVal,
      ),
      this.prisma.$queryRawUnsafe<
        Array<{
          day: string;
          cash_received: string;
        }>
      >(
        `SELECT TO_CHAR(sold_at, 'YYYY-MM-DD') AS day,
                SUM(paid_amount)::text AS cash_received
         FROM sales
         WHERE status = 'COMPLETED'
           AND payment_method = 'CASH'
           AND sold_at >= $1
           AND sold_at <= $2
         GROUP BY 1
         ORDER BY 1 ASC`,
        dateFromVal,
        dateToVal,
      ),
    ]);

    const paymentIn = paymentRows
      .filter((r) => r.payment_type === PaymentType.PAYMENT_IN)
      .reduce((acc, r) => acc.add(new Decimal(r.total ?? '0')), new Decimal(0));

    const paymentOut = paymentRows
      .filter((r) => r.payment_type === PaymentType.PAYMENT_OUT)
      .reduce((acc, r) => acc.add(new Decimal(r.total ?? '0')), new Decimal(0));

    const totalCashFromSales = salesCashRows.reduce(
      (acc, r) => acc.add(new Decimal(r.cash_received ?? '0')),
      new Decimal(0),
    );

    return {
      totalPaymentIn: paymentIn,
      totalPaymentOut: paymentOut,
      netCashflow: paymentIn.sub(paymentOut),
      totalCashFromSales,
      dailyPayments: paymentRows,
      dailySalesCash: salesCashRows,
    };
  }

  async getDailySummary(date: string) {
    const startOfDay = new Date(`${date}T00:00:00.000Z`);
    const endOfDay = new Date(`${date}T23:59:59.999Z`);

    const [salesAgg, paymentsIn, paymentsOut, newDebts] = await Promise.all([
      this.prisma.sale.aggregate({
        where: {
          soldAt: { gte: startOfDay, lte: endOfDay },
          status: SaleStatus.COMPLETED,
        },
        _sum: { totalAmount: true, profit: true, debtAmount: true },
        _count: { id: true },
      }),
      this.prisma.payment.aggregate({
        where: {
          paymentDate: { gte: startOfDay, lte: endOfDay },
          paymentType: PaymentType.PAYMENT_IN,
        },
        _sum: { amount: true },
        _count: { id: true },
      }),
      this.prisma.payment.aggregate({
        where: {
          paymentDate: { gte: startOfDay, lte: endOfDay },
          paymentType: PaymentType.PAYMENT_OUT,
        },
        _sum: { amount: true },
        _count: { id: true },
      }),
      this.prisma.sale.aggregate({
        where: {
          soldAt: { gte: startOfDay, lte: endOfDay },
          status: SaleStatus.COMPLETED,
          debtAmount: { gt: 0 },
        },
        _sum: { debtAmount: true },
        _count: { id: true },
      }),
    ]);

    return {
      date,
      sales: {
        count: salesAgg._count.id,
        revenue: new Decimal(salesAgg._sum.totalAmount ?? 0),
        profit: new Decimal(salesAgg._sum.profit ?? 0),
      },
      payments: {
        in: {
          count: paymentsIn._count.id,
          total: new Decimal(paymentsIn._sum.amount ?? 0),
        },
        out: {
          count: paymentsOut._count.id,
          total: new Decimal(paymentsOut._sum.amount ?? 0),
        },
      },
      newDebts: {
        count: newDebts._count.id,
        total: new Decimal(newDebts._sum.debtAmount ?? 0),
      },
    };
  }
}
