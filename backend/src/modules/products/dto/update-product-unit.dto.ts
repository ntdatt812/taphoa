import { IsString, IsOptional, IsNumber, IsBoolean, IsPositive, IsInt, Min } from 'class-validator';

export class UpdateProductUnitDto {
  @IsOptional()
  @IsString()
  unitName?: string;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  conversionRate?: number;

  @IsOptional()
  @IsString()
  barcode?: string;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  salePrice?: number;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}
