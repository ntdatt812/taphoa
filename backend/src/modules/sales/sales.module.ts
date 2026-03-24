import { Module } from '@nestjs/common';
import { SalesService } from './sales.service';
import { SalesController } from './sales.controller';
import { InventoryModule } from '../inventory/inventory.module';
import { CodeGeneratorService } from '../../common/utils/code-generator';

@Module({
  imports: [InventoryModule],
  providers: [SalesService, CodeGeneratorService],
  controllers: [SalesController],
  exports: [SalesService],
})
export class SalesModule {}
