import { IsUUID, IsNumber, IsArray, ValidateNested, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class PriceRuleItemDto {
  @IsUUID('4')
  productUnitId: string;

  @IsNumber()
  @Min(0)
  price: number;
}

export class BulkPriceRulesDto {
  @IsUUID('4')
  customerGroupId: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PriceRuleItemDto)
  rules: PriceRuleItemDto[];
}
