import { IsString, IsOptional, IsInt, IsBoolean, Min } from 'class-validator';

export class CreateCustomerGroupDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number = 0;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean = false;
}
