import { IsUUID, IsInt, IsOptional, IsString } from 'class-validator';

export class AdjustPointsDto {
  @IsUUID('4')
  customerId: string;

  @IsInt()
  points: number;

  @IsOptional()
  @IsString()
  note?: string;
}
