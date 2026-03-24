import { IsEnum, IsOptional, IsString, IsArray, ValidateNested, ArrayMinSize } from 'class-validator';
import { Type } from 'class-transformer';
import { StockAdjustmentType } from '@prisma/client';
import { CreateStockAdjustmentItemDto } from './create-stock-adjustment-item.dto';

export class CreateStockAdjustmentDto {
  @IsEnum(StockAdjustmentType)
  type: StockAdjustmentType;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateStockAdjustmentItemDto)
  items: CreateStockAdjustmentItemDto[];
}
