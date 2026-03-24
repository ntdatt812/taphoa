import { IsString, IsNumber, IsOptional, Min, IsUUID } from 'class-validator';

export class CreateStockAdjustmentItemDto {
  @IsUUID()
  productId: string;

  @IsNumber()
  @Min(0)
  actualQuantity: number;

  @IsOptional()
  @IsString()
  note?: string;
}
