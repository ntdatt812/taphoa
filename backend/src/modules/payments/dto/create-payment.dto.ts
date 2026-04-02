import {
  IsUUID,
  IsEnum,
  IsNumber,
  IsPositive,
  IsOptional,
  IsString,
  IsDateString,
} from 'class-validator';
import { PartyType, PaymentType, PaymentPartyMethod } from '@prisma/client';

export class CreatePaymentDto {
  @IsEnum(PartyType)
  partyType: PartyType;

  @IsUUID()
  partyId: string;

  @IsEnum(PaymentType)
  paymentType: PaymentType;

  @IsNumber()
  @IsPositive()
  amount: number;

  @IsEnum(PaymentPartyMethod)
  paymentMethod: PaymentPartyMethod;

  @IsOptional()
  @IsString()
  referenceType?: string;

  @IsOptional()
  @IsUUID()
  referenceId?: string;

  @IsOptional()
  @IsDateString()
  paymentDate?: string;

  @IsOptional()
  @IsString()
  note?: string;
}
