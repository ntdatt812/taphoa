import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import {
  PrismaClient,
  PartyType,
  PaymentType,
  DebtTransactionType,
} from '@prisma/client';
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
          paymentDate: new Date(dto.paymentDate),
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
}
