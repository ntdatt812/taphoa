import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Query,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { StockAdjustmentsService } from './stock-adjustments.service';
import { CreateStockAdjustmentDto } from './dto/create-stock-adjustment.dto';
import { StockAdjustmentQueryDto } from './dto/stock-adjustment-query.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('stock-adjustments')
export class StockAdjustmentsController {
  constructor(private readonly stockAdjustmentsService: StockAdjustmentsService) {}

  @Get()
  @Roles(UserRole.OWNER, UserRole.STOCK_KEEPER)
  findAll(@Query() query: StockAdjustmentQueryDto) {
    return this.stockAdjustmentsService.findAll(query);
  }

  @Get(':id')
  @Roles(UserRole.OWNER, UserRole.STOCK_KEEPER)
  findById(@Param('id') id: string) {
    return this.stockAdjustmentsService.findById(id);
  }

  @Post()
  @Roles(UserRole.OWNER, UserRole.STOCK_KEEPER)
  create(
    @Body() dto: CreateStockAdjustmentDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.stockAdjustmentsService.create(dto, user.id);
  }

  @Post(':id/confirm')
  @Roles(UserRole.OWNER, UserRole.STOCK_KEEPER)
  confirm(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.stockAdjustmentsService.confirm(id, user.id);
  }

  @Post(':id/cancel')
  @Roles(UserRole.OWNER)
  cancel(@Param('id') id: string) {
    return this.stockAdjustmentsService.cancel(id);
  }
}
