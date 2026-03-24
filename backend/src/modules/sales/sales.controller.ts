import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Query,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { SalesService } from './sales.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { SaleQueryDto } from './dto/sale-query.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('sales')
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Get()
  @Roles(UserRole.OWNER, UserRole.CASHIER, UserRole.ACCOUNTANT)
  findAll(@Query() query: SaleQueryDto) {
    return this.salesService.findAll(query);
  }

  @Get('today')
  @Roles(UserRole.OWNER, UserRole.CASHIER)
  getToday() {
    return this.salesService.getToday();
  }

  @Get(':id')
  @Roles(UserRole.OWNER, UserRole.CASHIER, UserRole.ACCOUNTANT)
  findById(@Param('id') id: string) {
    return this.salesService.findById(id);
  }

  @Post()
  @Roles(UserRole.OWNER, UserRole.CASHIER)
  create(@Body() dto: CreateSaleDto, @CurrentUser() user: { id: string }) {
    return this.salesService.create(dto, user.id);
  }

  @Post(':id/return')
  @Roles(UserRole.OWNER)
  returnSale(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    return this.salesService.returnSale(id, user.id);
  }
}
