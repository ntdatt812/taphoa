import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Query,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { BatchesService } from './batches.service';
import { CreateBatchDto } from './dto/create-batch.dto';
import { BatchQueryDto } from './dto/batch-query.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('batches')
export class BatchesController {
  constructor(private readonly batchesService: BatchesService) {}

  @Post()
  @Roles(UserRole.OWNER, UserRole.STOCK_KEEPER)
  create(
    @Body() dto: CreateBatchDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.batchesService.create(dto, user.id);
  }

  @Get()
  @Roles(UserRole.OWNER, UserRole.STOCK_KEEPER)
  findAll(@Query() query: BatchQueryDto) {
    return this.batchesService.findAll(query);
  }

  @Get('expiring')
  @Roles(UserRole.OWNER, UserRole.STOCK_KEEPER, UserRole.CASHIER)
  getExpiringBatches(@Query('days') days: string) {
    const daysAhead = days ? parseInt(days, 10) : 30;
    return this.batchesService.getExpiringBatches(daysAhead);
  }

  @Get('expired')
  @Roles(UserRole.OWNER, UserRole.STOCK_KEEPER)
  getExpiredBatches() {
    return this.batchesService.getExpiredBatches();
  }

  @Get('product/:productId')
  @Roles(UserRole.OWNER, UserRole.STOCK_KEEPER)
  findByProduct(@Param('productId') productId: string) {
    return this.batchesService.findByProduct(productId);
  }
}
