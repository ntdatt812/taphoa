import { IsOptional, IsEnum } from 'class-validator';
import { StockAdjustmentType, StockAdjustmentStatus } from '@prisma/client';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export class StockAdjustmentQueryDto extends PaginationDto {
  @IsOptional()
  @IsEnum(StockAdjustmentType)
  type?: StockAdjustmentType;

  @IsOptional()
  @IsEnum(StockAdjustmentStatus)
  status?: StockAdjustmentStatus;
}
