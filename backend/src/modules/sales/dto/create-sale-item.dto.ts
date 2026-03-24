import { IsUUID, IsNumber, IsPositive, IsOptional, Min } from 'class-validator';

export class CreateSaleItemDto {
  @IsUUID()
  productUnitId: string;

  @IsNumber()
  @IsPositive()
  quantity: number;

  @IsNumber()
  @IsPositive()
  unitPrice: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  discount?: number = 0;
}
