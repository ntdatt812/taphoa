import { Controller, Get, Query } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { DebtsService } from './debts.service';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { Roles } from '../../common/decorators/roles.decorator';

@Controller('debts')
export class DebtsController {
  constructor(private readonly debtsService: DebtsService) {}

  @Get('summary')
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT)
  getSummary() {
    return this.debtsService.getDebtSummary();
  }

  @Get('customers')
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT)
  getCustomerDebts(@Query() pagination: PaginationDto) {
    return this.debtsService.getCustomerDebts(pagination);
  }

  @Get('suppliers')
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT)
  getSupplierDebts(@Query() pagination: PaginationDto) {
    return this.debtsService.getSupplierDebts(pagination);
  }
}
