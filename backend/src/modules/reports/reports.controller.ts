import { Controller, Get, Query } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { ReportsService } from './reports.service';
import { ReportQueryDto } from './dto/report-query.dto';
import { Roles } from '../../common/decorators/roles.decorator';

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

  @Get('daily-summary')
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT, UserRole.CASHIER)
  getDailySummary(@Query('date') date: string) {
    const target = date ?? new Date().toISOString().split('T')[0];
    return this.reportsService.getDailySummary(target);
  }
}
