import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  ParseUUIDPipe,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { PurchaseOrdersService } from './purchase-orders.service';
import { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto';
import { UpdatePurchaseOrderDto } from './dto/update-purchase-order.dto';
import { PurchaseOrderQueryDto } from './dto/purchase-order-query.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('purchase-orders')
export class PurchaseOrdersController {
  constructor(private purchaseOrdersService: PurchaseOrdersService) {}

  @Get()
  @Roles(UserRole.OWNER, UserRole.STOCK_KEEPER, UserRole.ACCOUNTANT)
  findAll(@Query() query: PurchaseOrderQueryDto) {
    return this.purchaseOrdersService.findAll(query);
  }

  @Get(':id')
  @Roles(UserRole.OWNER, UserRole.STOCK_KEEPER, UserRole.ACCOUNTANT)
  findById(@Param('id', ParseUUIDPipe) id: string) {
    return this.purchaseOrdersService.findById(id);
  }

  @Post()
  @Roles(UserRole.OWNER, UserRole.STOCK_KEEPER)
  create(
    @Body() dto: CreatePurchaseOrderDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.purchaseOrdersService.create(dto, userId);
  }

  @Patch(':id')
  @Roles(UserRole.OWNER, UserRole.STOCK_KEEPER)
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdatePurchaseOrderDto) {
    return this.purchaseOrdersService.update(id, dto);
  }

  @Post(':id/confirm')
  @Roles(UserRole.OWNER, UserRole.STOCK_KEEPER)
  confirm(@Param('id', ParseUUIDPipe) id: string) {
    return this.purchaseOrdersService.confirm(id);
  }

  @Post(':id/receive')
  @Roles(UserRole.OWNER, UserRole.STOCK_KEEPER)
  receive(@Param('id', ParseUUIDPipe) id: string, @CurrentUser('id') userId: string) {
    return this.purchaseOrdersService.receive(id, userId);
  }

  @Post(':id/cancel')
  @Roles(UserRole.OWNER)
  cancel(@Param('id', ParseUUIDPipe) id: string) {
    return this.purchaseOrdersService.cancel(id);
  }
}
