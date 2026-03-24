import { IsOptional, IsEnum } from 'class-validator';
import { InventoryTransactionType } from '@prisma/client';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export class InventoryTransactionQueryDto extends PaginationDto {
  @IsOptional()
  @IsEnum(InventoryTransactionType)
  transactionType?: InventoryTransactionType;
}
