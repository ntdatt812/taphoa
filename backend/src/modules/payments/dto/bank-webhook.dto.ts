import { IsString, IsNumber, IsOptional, IsIn, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

// ────────────────────────────────────────────────────────────────────────────
// SePay webhook payload (https://docs.sepay.vn)
// POST /payments/webhook/bank  →  Header: Authorization: Apikey <token>
// ────────────────────────────────────────────────────────────────────────────
export class SePayWebhookDto {
  @IsNumber()
  id: number;

  @IsOptional()
  @IsString()
  gateway?: string;

  @IsOptional()
  @IsString()
  transactionDate?: string;

  @IsOptional()
  @IsString()
  accountNumber?: string;

  @IsString()
  content: string; // nội dung chuyển khoản

  @IsString()
  @IsIn(['in', 'out'])
  transferType: 'in' | 'out';

  @IsNumber()
  transferAmount: number;

  @IsOptional()
  @IsString()
  referenceCode?: string;
}

// ────────────────────────────────────────────────────────────────────────────
// Casso webhook payload (https://docs.casso.vn)
// POST /payments/webhook/bank  →  Header: Signature: <hmac>
// ────────────────────────────────────────────────────────────────────────────
class CassoTransaction {
  @IsOptional()
  id?: number;

  @IsOptional()
  @IsString()
  tid?: string;

  @IsString()
  description: string; // nội dung chuyển khoản

  @IsNumber()
  amount: number; // > 0 = tiền vào, < 0 = tiền ra

  @IsOptional()
  @IsString()
  when?: string;
}

export class CassoWebhookDto {
  @IsOptional()
  @IsNumber()
  error?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CassoTransaction)
  data?: CassoTransaction[];
}

// ────────────────────────────────────────────────────────────────────────────
// Normalized internal format (dùng trong service)
// ────────────────────────────────────────────────────────────────────────────
export interface NormalizedBankTransaction {
  content: string;       // nội dung chuyển khoản (uppercase)
  amount: number;        // số tiền VND
  reference: string;     // mã tham chiếu ngân hàng
  isIncoming: boolean;   // tiền vào = true
}
