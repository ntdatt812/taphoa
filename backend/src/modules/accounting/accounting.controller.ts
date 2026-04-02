import { Controller, Get, Param, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { UserRole } from '@prisma/client';
import { AccountingService } from './accounting.service';
import { Roles } from '../../common/decorators/roles.decorator';

@Controller('accounting')
export class AccountingController {
  constructor(private readonly accountingService: AccountingService) {}

  @Get('sales-journal')
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT)
  getSalesJournal(
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    return this.accountingService.getSalesJournal(dateFrom, dateTo);
  }

  @Get('purchase-journal')
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT)
  getPurchaseJournal(
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    return this.accountingService.getPurchaseJournal(dateFrom, dateTo);
  }

  @Get('debt-aging')
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT)
  getDebtAging(
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    return this.accountingService.getDebtReport(dateFrom, dateTo);
  }

  @Get('export/:type')
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT)
  async exportExcel(
    @Param('type') type: 'sales' | 'purchases' | 'debt-aging',
    @Query('dateFrom') dateFrom: string,
    @Query('dateTo') dateTo: string,
    @Res() res: Response,
  ) {
    await this.accountingService.exportAccountingExcel(type, dateFrom, dateTo, res);
  }
}
