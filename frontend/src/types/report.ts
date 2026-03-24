export interface RevenueData {
  period: string;
  revenue: number;
  cost: number;
  profit: number;
  orderCount: number;
}

export interface TopProduct {
  productId: string;
  productName: string;
  sku: string;
  totalQuantity: number;
  totalRevenue: number;
  totalProfit: number;
}

export interface DailySummary {
  date: string;
  salesCount: number;
  revenue: number;
  profit: number;
  paymentsIn: number;
  paymentsOut: number;
  newDebts: number;
}
