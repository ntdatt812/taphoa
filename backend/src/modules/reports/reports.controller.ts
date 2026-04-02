import { Controller, Get, Param, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { UserRole } from '@prisma/client';
import { ReportsService } from './reports.service';
import { ReportQueryDto } from './dto/report-query.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { exportToExcel } from '../../common/utils/excel-export';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('revenue')
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT)
  getRevenue(@Query() query: ReportQueryDto) {
    return this.reportsService.getRevenue(query);
  }

  @Get('profit')
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT)
  getProfit(@Query() query: ReportQueryDto) {
    return this.reportsService.getProfit(query);
  }

  @Get('top-products')
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT)
  getTopProducts(@Query() query: ReportQueryDto) {
    return this.reportsService.getTopProducts(query);
  }

  @Get('inventory-value')
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT, UserRole.STOCK_KEEPER)
  getInventoryValue() {
    return this.reportsService.getInventoryValue();
  }

  @Get('debt-summary')
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT)
  getDebtSummary() {
    return this.reportsService.getDebtSummary();
  }

  @Get('cashflow')
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT)
  getCashflow(@Query() query: ReportQueryDto) {
    return this.reportsService.getCashflow(query);
  }

  @Get('employee-performance')
  @Roles(UserRole.OWNER)
  getEmployeePerformance(@Query() query: ReportQueryDto) {
    return this.reportsService.getEmployeePerformance(query.dateFrom, query.dateTo);
  }

  @Get('daily-summary')
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT, UserRole.CASHIER)
  getDailySummary(@Query('date') date: string) {
    const target = date ?? new Date().toISOString().split('T')[0];
    return this.reportsService.getDailySummary(target);
  }

  @Get('customer-analytics/:customerId')
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT)
  getCustomerAnalytics(@Param('customerId') customerId: string) {
    return this.reportsService.getCustomerAnalytics(customerId);
  }

  @Get('return-analytics')
  @Roles(UserRole.OWNER)
  getReturnAnalytics(@Query() query: ReportQueryDto) {
    return this.reportsService.getReturnAnalytics(query.dateFrom, query.dateTo);
  }

  @Get('export/revenue')
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT)
  async exportRevenue(
    @Query('dateFrom') dateFrom: string,
    @Query('dateTo') dateTo: string,
    @Res() res: Response,
  ) {
    const data = await this.reportsService.getRevenueExportData(dateFrom, dateTo);
    await exportToExcel(res, 'bao-cao-doanh-thu', [
      {
        name: 'Doanh thu',
        columns: [
          { header: 'Mã HĐ', key: 'code', width: 20 },
          { header: 'Ngày', key: 'date', width: 12 },
          { header: 'Khách hàng', key: 'customer', width: 25 },
          { header: 'Thu ngân', key: 'cashier', width: 20 },
          { header: 'Tạm tính', key: 'subtotal', width: 15 },
          { header: 'Chiết khấu', key: 'discount', width: 15 },
          { header: 'Tổng', key: 'total', width: 15 },
          { header: 'Giá vốn', key: 'cost', width: 15 },
          { header: 'Lợi nhuận', key: 'profit', width: 15 },
          { header: 'Thanh toán', key: 'paymentMethod', width: 12 },
        ],
        rows: data,
      },
    ]);
  }

  @Get('export/inventory')
  @Roles(UserRole.OWNER, UserRole.STOCK_KEEPER, UserRole.ACCOUNTANT)
  async exportInventory(@Res() res: Response) {
    const data = await this.reportsService.getInventoryExportData();
    await exportToExcel(res, 'ton-kho', [
      {
        name: 'Tồn kho',
        columns: [
          { header: 'SKU', key: 'sku', width: 15 },
          { header: 'Tên SP', key: 'name', width: 30 },
          { header: 'Danh mục', key: 'category', width: 20 },
          { header: 'ĐV gốc', key: 'baseUnit', width: 10 },
          { header: 'Tồn kho', key: 'quantity', width: 12 },
          { header: 'Giá vốn', key: 'costPrice', width: 15 },
          { header: 'Giá trị', key: 'totalValue', width: 18 },
        ],
        rows: data,
      },
    ]);
  }

  @Get('export/debts')
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT)
  async exportDebts(@Res() res: Response) {
    const { customers, suppliers } =
      await this.reportsService.getDebtsExportData();
    await exportToExcel(res, 'cong-no', [
      {
        name: 'Công nợ khách hàng',
        columns: [
          { header: 'Mã KH', key: 'code', width: 12 },
          { header: 'Tên', key: 'name', width: 25 },
          { header: 'SĐT', key: 'phone', width: 15 },
          { header: 'Nợ hiện tại', key: 'currentDebt', width: 18 },
          { header: 'Hạn mức', key: 'debtLimit', width: 18 },
        ],
        rows: customers,
      },
      {
        name: 'Công nợ NCC',
        columns: [
          { header: 'Mã NCC', key: 'code', width: 12 },
          { header: 'Tên', key: 'name', width: 25 },
          { header: 'SĐT', key: 'phone', width: 15 },
          { header: 'Nợ hiện tại', key: 'currentDebt', width: 18 },
        ],
        rows: suppliers,
      },
    ]);
  }
}
