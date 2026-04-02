import { Controller, Get, Query } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { TaxService } from './tax.service';
import { Roles } from '../../common/decorators/roles.decorator';

@Controller('tax')
export class TaxController {
  constructor(private readonly taxService: TaxService) {}

  @Get('calculate')
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT, UserRole.CASHIER)
  calculate(@Query('amount') amount: string) {
    const parsed = parseFloat(amount ?? '0');
    return this.taxService.calculateVAT(isNaN(parsed) ? 0 : parsed);
  }

  @Get('report')
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT)
  getVATReport(
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    return this.taxService.getVATReport(dateFrom, dateTo);
  }

  @Get('report/monthly')
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT)
  getVATReportByMonth(
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    return this.taxService.getVATReportByMonth(dateFrom, dateTo);
  }
}
