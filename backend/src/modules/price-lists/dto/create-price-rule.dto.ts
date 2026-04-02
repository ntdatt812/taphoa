import { IsUUID, IsNumber, Min } from 'class-validator';

export class CreatePriceRuleDto {
  @IsUUID('4')
  customerGroupId: string;

  @IsUUID('4')
  productUnitId: string;

  @IsNumber()
  @Min(0)
  price: number;
}
