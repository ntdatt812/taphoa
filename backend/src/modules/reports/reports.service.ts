import { Injectable } from '@nestjs/common';
import { SaleStatus, PaymentType } from '@prisma/client';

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
      revenue: Number(r.revenue ?? '0'),
      cost: Number(r.cost ?? '0'),
      profit: Number(r.profit ?? '0'),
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

    const totalRevenue = Number(result._sum.totalAmount ?? 0);
    const totalCost = Number(result._sum.totalCost ?? 0);
    const grossProfit = Number(result._sum.profit ?? 0);
    const profitMargin = totalRevenue === 0
      ? 0
      : Math.round((grossProfit / totalRevenue) * 10000) / 100;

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
      totalQuantitySold: Number(r.total_quantity_sold ?? '0'),
      totalRevenue: Number(r.total_revenue ?? '0'),
      totalProfit: Number(r.total_profit ?? '0'),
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
      totalQuantity: Number(aggregate._sum.quantity ?? 0),
      totalCostValue: Number(aggregate._sum.totalCostValue ?? 0),
      top10ByValue: top10.map((item) => ({
        productId: item.product.id,
        productName: item.product.name,
        sku: item.product.sku,
        baseUnit: item.product.baseUnit,
        quantity: Number(item.quantity),
        costPrice: Number(item.costPrice),
        totalCostValue: Number(item.totalCostValue),
      })),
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

    const totalCustomerDebt = Number(customerDebtAgg._sum.currentDebt ?? 0);
    const totalSupplierDebt = Number(supplierDebtAgg._sum.currentDebt ?? 0);

    return {
      totalCustomerDebt,
      customerDebtorCount: customerDebtAgg._count.id,
      totalSupplierDebt,
      supplierCreditorCount: supplierDebtAgg._count.id,
      netDebt: totalCustomerDebt - totalSupplierDebt,
      topDebtors: topDebtors.map((d) => ({
        id: d.id,
        name: d.name,
        phone: d.phone,
        debt: Number(d.currentDebt),
      })),
      topCreditors: topCreditors.map((c) => ({
        id: c.id,
        name: c.name,
        phone: c.phone,
        debt: Number(c.currentDebt),
      })),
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
      .reduce((acc, r) => acc + Number(r.total ?? '0'), 0);

    const paymentOut = paymentRows
      .filter((r) => r.payment_type === PaymentType.PAYMENT_OUT)
      .reduce((acc, r) => acc + Number(r.total ?? '0'), 0);

    const totalCashFromSales = salesCashRows.reduce(
      (acc, r) => acc + Number(r.cash_received ?? '0'),
      0,
    );

    return {
      totalPaymentIn: paymentIn,
      totalPaymentOut: paymentOut,
      netCashflow: paymentIn - paymentOut,
      totalCashFromSales,
      dailyPayments: paymentRows,
      dailySalesCash: salesCashRows,
    };
  }

  async getEmployeePerformance(dateFrom?: string, dateTo?: string) {
    const dateFromVal = dateFrom ? new Date(dateFrom) : new Date(new Date().setDate(new Date().getDate() - 30));
    const dateToVal = dateTo ? new Date(dateTo) : new Date();

    const rows = await this.prisma.$queryRawUnsafe<Array<{
      user_id: string;
      full_name: string;
      role: string;
      total_sales: string;
      total_revenue: string;
      total_profit: string;
      order_count: string;
      avg_order_value: string;
    }>>(
      `SELECT u.id AS user_id, u.full_name, u.role,
              COUNT(s.id)::text AS order_count,
              COALESCE(SUM(s.total_amount), 0)::text AS total_revenue,
              COALESCE(SUM(s.profit), 0)::text AS total_profit,
              CASE WHEN COUNT(s.id) > 0 THEN (SUM(s.total_amount) / COUNT(s.id))::text ELSE '0' END AS avg_order_value
       FROM users u
       LEFT JOIN sales s ON s.created_by = u.id AND s.status = 'COMPLETED' AND s.sold_at >= $1 AND s.sold_at <= $2
       WHERE u.is_active = true
       GROUP BY u.id, u.full_name, u.role
       ORDER BY total_revenue DESC`,
      dateFromVal, dateToVal
    );

    return rows.map(r => ({
      userId: r.user_id,
      fullName: r.full_name,
      role: r.role,
      orderCount: parseInt(r.order_count),
      totalRevenue: Number(r.total_revenue),
      totalProfit: Number(r.total_profit),
      avgOrderValue: Number(r.avg_order_value),
    }));
  }

  async getRevenueExportData(dateFrom?: string, dateTo?: string) {
    const where: Record<string, unknown> = { status: SaleStatus.COMPLETED };
    if (dateFrom || dateTo) {
      where.soldAt = {
        ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
        ...(dateTo ? { lte: new Date(dateTo) } : {}),
      };
    }

    const sales = await this.prisma.sale.findMany({
      where,
      orderBy: { soldAt: 'desc' },
      include: {
        customer: { select: { name: true } },
        creator: { select: { fullName: true } },
      },
    });

    return sales.map((s) => ({
      code: s.code,
      date: s.soldAt.toISOString().slice(0, 10),
      customer: s.customer?.name ?? 'Khách lẻ',
      cashier: s.creator.fullName,
      subtotal: Number(s.subtotal),
      discount: Number(s.discountAmount),
      total: Number(s.totalAmount),
      cost: Number(s.totalCost),
      profit: Number(s.profit),
      paymentMethod: s.paymentMethod,
    }));
  }

  async getInventoryExportData() {
    const items = await this.prisma.inventory.findMany({
      include: {
        product: {
          select: {
            sku: true,
            name: true,
            baseUnit: true,
            category: { select: { name: true } },
          },
        },
      },
      orderBy: { product: { name: 'asc' } },
    });

    return items.map((i) => ({
      sku: i.product.sku,
      name: i.product.name,
      category: i.product.category?.name ?? '',
      baseUnit: i.product.baseUnit,
      quantity: Number(i.quantity),
      costPrice: Number(i.costPrice),
      totalValue: Number(i.totalCostValue),
    }));
  }

  async getDebtsExportData() {
    const customers = await this.prisma.customer.findMany({
      where: { currentDebt: { gt: 0 } },
      orderBy: { currentDebt: 'desc' },
    });

    const suppliers = await this.prisma.supplier.findMany({
      where: { currentDebt: { gt: 0 } },
      orderBy: { currentDebt: 'desc' },
    });

    return {
      customers: customers.map((c) => ({
        code: c.code,
        name: c.name,
        phone: c.phone ?? '',
        currentDebt: Number(c.currentDebt),
        debtLimit: Number(c.debtLimit),
      })),
      suppliers: suppliers.map((s) => ({
        code: s.code,
        name: s.name,
        phone: s.phone ?? '',
        currentDebt: Number(s.currentDebt),
      })),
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
        revenue: Number(salesAgg._sum.totalAmount ?? 0),
        profit: Number(salesAgg._sum.profit ?? 0),
      },
      payments: {
        in: {
          count: paymentsIn._count.id,
          total: Number(paymentsIn._sum.amount ?? 0),
        },
        out: {
          count: paymentsOut._count.id,
          total: Number(paymentsOut._sum.amount ?? 0),
        },
      },
      newDebts: {
        count: newDebts._count.id,
        total: Number(newDebts._sum.debtAmount ?? 0),
      },
    };
  }

  async getCustomerAnalytics(customerId: string) {
    const [salesAgg, recentSales, topProducts, monthlyTrend] = await Promise.all([
      this.prisma.sale.aggregate({
        where: { customerId, status: 'COMPLETED' },
        _sum: { totalAmount: true, profit: true },
        _count: { id: true },
      }),
      this.prisma.sale.findMany({
        where: { customerId, status: 'COMPLETED' },
        orderBy: { soldAt: 'desc' },
        take: 10,
        select: { id: true, code: true, totalAmount: true, soldAt: true },
      }),
      this.prisma.$queryRawUnsafe<Array<{
        product_name: string;
        total_qty: string;
        total_amount: string;
      }>>(
        `SELECT p.name AS product_name,
                SUM(si.base_quantity)::text AS total_qty,
                SUM(si.total_amount)::text AS total_amount
         FROM sale_items si
         JOIN products p ON p.id = si.product_id
         JOIN sales s ON s.id = si.sale_id
         WHERE s.customer_id = $1 AND s.status = 'COMPLETED'
         GROUP BY p.name
         ORDER BY SUM(si.total_amount) DESC
         LIMIT 10`,
        customerId,
      ),
      this.prisma.$queryRawUnsafe<Array<{ month: string; total: string; count: string }>>(
        `SELECT TO_CHAR(sold_at, 'YYYY-MM') AS month,
                SUM(total_amount)::text AS total,
                COUNT(id)::text AS count
         FROM sales
         WHERE customer_id = $1 AND status = 'COMPLETED'
           AND sold_at >= NOW() - INTERVAL '6 months'
         GROUP BY 1 ORDER BY 1`,
        customerId,
      ),
    ]);

    return {
      lifetime: {
        totalSpent: Number(salesAgg._sum.totalAmount ?? 0),
        totalProfit: Number(salesAgg._sum.profit ?? 0),
        orderCount: salesAgg._count.id,
        avgOrderValue:
          salesAgg._count.id > 0
            ? Number(salesAgg._sum.totalAmount ?? 0) / salesAgg._count.id
            : 0,
      },
      recentSales,
      topProducts: topProducts.map((p) => ({
        productName: p.product_name,
        totalQty: Number(p.total_qty),
        totalAmount: Number(p.total_amount),
      })),
      monthlyTrend: monthlyTrend.map((m) => ({
        month: m.month,
        total: Number(m.total),
        count: Number(m.count),
      })),
    };
  }

  async getReturnAnalytics(dateFrom?: string, dateTo?: string) {
    const dateFromVal = dateFrom
      ? new Date(dateFrom)
      : new Date(new Date().setDate(new Date().getDate() - 90));
    const dateToVal = dateTo ? new Date(dateTo) : new Date();

    const [returnedSales, totalSales] = await Promise.all([
      this.prisma.sale.count({
        where: { status: 'RETURNED', updatedAt: { gte: dateFromVal, lte: dateToVal } },
      }),
      this.prisma.sale.count({
        where: { soldAt: { gte: dateFromVal, lte: dateToVal } },
      }),
    ]);

    const topReturns = await this.prisma.$queryRawUnsafe<
      Array<{
        product_name: string;
        return_count: string;
        total_qty: string;
      }>
    >(
      `SELECT p.name AS product_name,
              COUNT(it.id)::text AS return_count,
              SUM(ABS(it.quantity_change))::text AS total_qty
       FROM inventory_transactions it
       JOIN products p ON p.id = it.product_id
       WHERE it.transaction_type = 'SALE_RETURN'
         AND it.created_at >= $1 AND it.created_at <= $2
       GROUP BY p.name
       ORDER BY SUM(ABS(it.quantity_change)) DESC
       LIMIT 10`,
      dateFromVal,
      dateToVal,
    );

    return {
      returnRate: totalSales > 0 ? ((returnedSales / totalSales) * 100).toFixed(2) : '0',
      returnedCount: returnedSales,
      totalCount: totalSales,
      topReturnedProducts: topReturns.map((r) => ({
        productName: r.product_name,
        returnCount: Number(r.return_count),
        totalQty: Number(r.total_qty),
      })),
    };
  }
}
