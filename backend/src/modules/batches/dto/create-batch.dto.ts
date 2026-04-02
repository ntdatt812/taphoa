import {
  IsUUID,
  IsOptional,
  IsString,
  IsNumber,
  Min,
  IsDateString,
} from 'class-validator';

export class CreateBatchDto {
  @IsUUID()
  productId: string;

  @IsOptional()
  @IsString()
  batchNumber?: string;

  @IsNumber()
  @Min(0)
  quantity: number;

  @IsNumber()
  @Min(0)
  costPrice: number;

  @IsDateString()
  expiryDate: string;
}
