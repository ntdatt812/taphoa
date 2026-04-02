import {
  Injectable,
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import {
  PrismaClient,
  PartyType,
  PaymentType,
  PaymentPartyMethod,
  DebtTransactionType,
} from '@prisma/client';
import { NormalizedBankTransaction } from './dto/bank-webhook.dto';
import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '../../prisma/prisma.service';
import { CodeGeneratorService } from '../../common/utils/code-generator';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PaymentQueryDto } from './dto/payment-query.dto';

type PrismaTransactionClient = Omit<
  PrismaClient,
  '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'
>;

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly codeGenerator: CodeGeneratorService,
  ) {}

  async findAll(params: PaymentQueryDto) {
    const { page = 1, limit = 20, partyType, paymentType, dateFrom, dateTo } = params;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (partyType) where.partyType = partyType;
    if (paymentType) where.paymentType = paymentType;

    if (dateFrom || dateTo) {
      where.paymentDate = {
        ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
        ...(dateTo ? { lte: new Date(dateTo) } : {}),
      };
    }

    const [data, total] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { paymentDate: 'desc' },
        include: {
          creator: { select: { id: true, fullName: true } },
        },
      }),
      this.prisma.payment.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findById(id: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
      include: {
        creator: { select: { id: true, fullName: true } },
      },
    });

    if (!payment) {
      throw new NotFoundException(`Không tìm thấy phiếu thu/chi với id ${id}`);
    }

    return payment;
  }

  async create(dto: CreatePaymentDto, userId: string) {
    return this.prisma.$transaction(async (tx: PrismaTransactionClient) => {
      const codePrefix = dto.paymentType === PaymentType.PAYMENT_IN ? 'PT' : 'PC';
      const code = await this.codeGenerator.generate(codePrefix, tx);
      const amount = new Decimal(dto.amount);

      // Get current party debt
      let balanceBefore: Decimal;
      if (dto.partyType === PartyType.CUSTOMER) {
        const customer = await tx.customer.findUnique({
          where: { id: dto.partyId },
        });
        if (!customer) {
          throw new NotFoundException(`Không tìm thấy khách hàng ${dto.partyId}`);
        }
        balanceBefore = new Decimal(customer.currentDebt);
      } else {
        const supplier = await tx.supplier.findUnique({
          where: { id: dto.partyId },
        });
        if (!supplier) {
          throw new NotFoundException(`Không tìm thấy nhà cung cấp ${dto.partyId}`);
        }
        balanceBefore = new Decimal(supplier.currentDebt);
      }

      const balanceAfter = balanceBefore.sub(amount);

      if (balanceAfter.lessThan(0)) {
        throw new BadRequestException(
          `Số tiền thanh toán (${amount}) vượt quá nợ hiện tại (${balanceBefore})`,
        );
      }

      // Create payment record
      const payment = await tx.payment.create({
        data: {
          code,
          partyType: dto.partyType,
          partyId: dto.partyId,
          paymentType: dto.paymentType,
          amount,
          paymentMethod: dto.paymentMethod,
          referenceType: dto.referenceType ?? null,
          referenceId: dto.referenceId ?? null,
          note: dto.note,
          paymentDate: dto.paymentDate ? new Date(dto.paymentDate) : new Date(),
          createdBy: userId,
        },
      });

      // Determine debt transaction type
      const debtTxType =
        dto.paymentType === PaymentType.PAYMENT_IN
          ? DebtTransactionType.PAYMENT_IN
          : DebtTransactionType.PAYMENT_OUT;

      // Create debt transaction (negative amount = reduces debt)
      await tx.debtTransaction.create({
        data: {
          partyType: dto.partyType,
          partyId: dto.partyId,
          transactionType: debtTxType,
          referenceType: 'Payment',
          referenceId: payment.id,
          amount: amount.neg(),
          balanceBefore,
          balanceAfter,
          createdBy: userId,
        },
      });

      // Update party currentDebt
      if (dto.partyType === PartyType.CUSTOMER) {
        await tx.customer.update({
          where: { id: dto.partyId },
          data: { currentDebt: balanceAfter },
        });
      } else {
        await tx.supplier.update({
          where: { id: dto.partyId },
          data: { currentDebt: balanceAfter },
        });
      }

      // Update reference document paidAmount/debtAmount if provided
      if (dto.referenceId && dto.referenceType) {
        if (dto.referenceType === 'Sale') {
          const sale = await tx.sale.findUnique({ where: { id: dto.referenceId } });
          if (sale) {
            const newPaid = new Decimal(sale.paidAmount).add(amount);
            const newDebt = new Decimal(sale.debtAmount).sub(amount);
            await tx.sale.update({
              where: { id: dto.referenceId },
              data: {
                paidAmount: newPaid,
                debtAmount: newDebt.lessThan(0) ? new Decimal(0) : newDebt,
              },
            });
          }
        } else if (dto.referenceType === 'PurchaseOrder') {
          const po = await tx.purchaseOrder.findUnique({ where: { id: dto.referenceId } });
          if (po) {
            const newPaid = new Decimal(po.paidAmount).add(amount);
            const newDebt = new Decimal(po.debtAmount).sub(amount);
            await tx.purchaseOrder.update({
              where: { id: dto.referenceId },
              data: {
                paidAmount: newPaid,
                debtAmount: newDebt.lessThan(0) ? new Decimal(0) : newDebt,
              },
            });
          }
        }
      }

      return payment;
    });
  }

  // ─────────────────────────────────────────────────────────────────────────
  // BANK WEBHOOK — tự động nhận thanh toán chuyển khoản
  // Hỗ trợ: SePay (transferType/transferAmount) + Casso (data[].amount)
  // ─────────────────────────────────────────────────────────────────────────
  async processWebhook(
    payload: Record<string, any>,
    authToken: string | undefined,
  ): Promise<{ success: boolean; matched: boolean; message: string }> {
    // 1. Xác thực secret token
    const secret = process.env.BANK_WEBHOOK_SECRET;
    if (secret && secret !== 'change_me_in_production') {
      const token = (authToken ?? '').replace(/^apikey\s+/i, '').trim();
      if (token !== secret) {
        throw new UnauthorizedException('Invalid webhook token');
      }
    }

    // 2. Normalize payload → NormalizedBankTransaction
    let tx: NormalizedBankTransaction | null = null;

    if (payload.transferType !== undefined) {
      // SePay format
      tx = {
        content: String(payload.content ?? '').toUpperCase(),
        amount: Number(payload.transferAmount ?? 0),
        reference: String(payload.referenceCode ?? payload.id ?? ''),
        isIncoming: payload.transferType === 'in',
      };
    } else if (Array.isArray(payload.data) && payload.data.length > 0) {
      // Casso format
      const row = payload.data[0];
      const amt = Number(row.amount ?? 0);
      tx = {
        content: String(row.description ?? '').toUpperCase(),
        amount: Math.abs(amt),
        reference: String(row.tid ?? row.id ?? ''),
        isIncoming: amt > 0,
      };
    }

    if (!tx) {
      this.logger.warn('Webhook: unknown payload format');
      return { success: false, matched: false, message: 'Unknown format' };
    }

    if (!tx.isIncoming || tx.amount <= 0) {
      return { success: true, matched: false, message: 'Skipped outgoing' };
    }

    this.logger.log(`Webhook: ${tx.amount.toLocaleString()}đ — "${tx.content}"`);

    // 3. Tìm system user (owner) để làm creator
    const owner = await this.prisma.user.findFirst({
      where: { role: 'OWNER' },
      select: { id: true },
    });
    if (!owner) {
      return { success: false, matched: false, message: 'No owner user found' };
    }

    // 4. Match theo mã đơn hàng: HD-YYYYMMDD-NNN
    const saleMatch = tx.content.match(/HD-\d{8}-\d{3}/);
    if (saleMatch) {
      const sale = await this.prisma.sale.findFirst({
        where: { code: saleMatch[0] },
      });
      if (sale && new Decimal(sale.debtAmount).gt(0) && sale.customerId) {
        const payAmt = new Decimal(tx.amount).gte(sale.debtAmount)
          ? new Decimal(sale.debtAmount)
          : new Decimal(tx.amount);

        await this.create(
          {
            partyType: PartyType.CUSTOMER,
            partyId: sale.customerId,
            paymentType: PaymentType.PAYMENT_IN,
            amount: Number(payAmt),
            paymentMethod: PaymentPartyMethod.TRANSFER,
            referenceType: 'Sale',
            referenceId: sale.id,
            note: `Tự động từ webhook – ${tx.reference}`,
            paymentDate: new Date().toISOString().split('T')[0],
          },
          owner.id,
        );

        this.logger.log(`Webhook matched sale ${saleMatch[0]}`);
        return { success: true, matched: true, message: `Matched sale ${saleMatch[0]}` };
      }
    }

    // 5. Match theo mã khách hàng: KH001
    const custMatch = tx.content.match(/\bKH\d{3,}\b/);
    if (custMatch) {
      const customer = await this.prisma.customer.findFirst({
        where: { code: custMatch[0] },
      });
      if (customer && new Decimal(customer.currentDebt).gt(0)) {
        const payAmt = new Decimal(tx.amount).gte(customer.currentDebt)
          ? new Decimal(customer.currentDebt)
          : new Decimal(tx.amount);

        await this.create(
          {
            partyType: PartyType.CUSTOMER,
            partyId: customer.id,
            paymentType: PaymentType.PAYMENT_IN,
            amount: Number(payAmt),
            paymentMethod: PaymentPartyMethod.TRANSFER,
            note: `Tự động từ webhook – ${tx.reference}`,
            paymentDate: new Date().toISOString().split('T')[0],
          },
          owner.id,
        );

        this.logger.log(`Webhook matched customer ${custMatch[0]}`);
        return { success: true, matched: true, message: `Matched customer ${custMatch[0]}` };
      }
    }

    this.logger.warn(`Webhook unmatched: "${tx.content}"`);
    return { success: true, matched: false, message: 'No matching sale/customer' };
  }
}
