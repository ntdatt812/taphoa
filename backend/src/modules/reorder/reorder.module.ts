import { Module } from '@nestjs/common';
import { ReorderService } from './reorder.service';
import { ReorderController } from './reorder.controller';
import { PurchaseOrdersModule } from '../purchase-orders/purchase-orders.module';

@Module({
  imports: [PurchaseOrdersModule],
  providers: [ReorderService],
  controllers: [ReorderController],
})
export class ReorderModule {}
