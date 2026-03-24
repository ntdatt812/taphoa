import { Module } from '@nestjs/common';
import { PurchaseOrdersService } from './purchase-orders.service';
import { PurchaseOrdersController } from './purchase-orders.controller';
import { InventoryModule } from '../inventory/inventory.module';
import { CodeGeneratorService } from '../../common/utils/code-generator';

@Module({
  imports: [InventoryModule],
  providers: [PurchaseOrdersService, CodeGeneratorService],
  controllers: [PurchaseOrdersController],
  exports: [PurchaseOrdersService],
})
export class PurchaseOrdersModule {}
