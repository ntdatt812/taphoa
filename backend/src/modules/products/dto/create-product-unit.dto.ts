import { IsString, IsOptional, IsNumber, IsBoolean, IsPositive } from 'class-validator';

export class CreateProductUnitDto {
  @IsString()
  unitName: string;

  @IsNumber()
  @IsPositive()
  conversionRate: number;

  @IsOptional()
  @IsString()
  barcode?: string;

  @IsNumber()
  @IsPositive()
  salePrice: number;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
