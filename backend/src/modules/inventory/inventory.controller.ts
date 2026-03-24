import { Controller, Get, Param, Query } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { InventoryService } from './inventory.service';
import { InventoryQueryDto } from './dto/inventory-query.dto';
import { InventoryTransactionQueryDto } from './dto/inventory-transaction-query.dto';
import { Roles } from '../../common/decorators/roles.decorator';

@Controller('inventory')
export class InventoryController {
  constructor(private inventoryService: InventoryService) {}

  @Get()
  @Roles(UserRole.OWNER, UserRole.STOCK_KEEPER, UserRole.ACCOUNTANT)
  findAll(@Query() query: InventoryQueryDto) {
    return this.inventoryService.findAll(query);
  }

  @Get('low-stock')
  @Roles(UserRole.OWNER, UserRole.STOCK_KEEPER)
  getLowStock() {
    return this.inventoryService.getLowStock();
  }

  @Get('value')
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT)
  getInventoryValue() {
    return this.inventoryService.getInventoryValue();
  }

  @Get(':productId')
  findByProductId(@Param('productId') productId: string) {
    return this.inventoryService.findByProductId(productId);
  }

  @Get(':productId/transactions')
  getTransactions(
    @Param('productId') productId: string,
    @Query() query: InventoryTransactionQueryDto,
  ) {
    return this.inventoryService.getTransactions(productId, query);
  }
}
