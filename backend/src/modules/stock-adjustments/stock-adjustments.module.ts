import { Module } from '@nestjs/common';
import { StockAdjustmentsService } from './stock-adjustments.service';
import { StockAdjustmentsController } from './stock-adjustments.controller';
import { InventoryModule } from '../inventory/inventory.module';
import { CodeGeneratorService } from '../../common/utils/code-generator';

@Module({
  imports: [InventoryModule],
  providers: [StockAdjustmentsService, CodeGeneratorService],
  controllers: [StockAdjustmentsController],
  exports: [StockAdjustmentsService],
})
export class StockAdjustmentsModule {}
