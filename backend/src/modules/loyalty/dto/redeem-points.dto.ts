import { IsUUID, IsInt, Min } from 'class-validator';

export class RedeemPointsDto {
  @IsUUID('4')
  customerId: string;

  @IsInt()
  @Min(1)
  points: number;
}
