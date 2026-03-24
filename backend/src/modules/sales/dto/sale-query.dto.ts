import { IsOptional, IsEnum, IsUUID, IsDateString } from 'class-validator';
import { SaleStatus } from '@prisma/client';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export class SaleQueryDto extends PaginationDto {
  @IsOptional()
  @IsEnum(SaleStatus)
  status?: SaleStatus;

  @IsOptional()
  @IsUUID()
  customerId?: string;

  @IsOptional()
  @IsDateString()
  dateFrom?: string;

  @IsOptional()
  @IsDateString()
  dateTo?: string;

  @IsOptional()
  @IsUUID()
  createdBy?: string;
}
