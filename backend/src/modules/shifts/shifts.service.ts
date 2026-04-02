import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaClient, ShiftStatus, PaymentMethod } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '../../prisma/prisma.service';
import { OpenShiftDto } from './dto/open-shift.dto';
import { CloseShiftDto } from './dto/close-shift.dto';
import { ShiftQueryDto } from './dto/shift-query.dto';

type PrismaTransactionClient = Omit<
  PrismaClient,
  '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'
>;

@Injectable()
export class ShiftsService {
  constructor(private readonly prisma: PrismaService) {}

  async openShift(dto: OpenShiftDto, userId: string) {
    const existing = await this.prisma.shift.findFirst({
      where: { userId, status: ShiftStatus.OPEN },
    });

    if (existing) {
      throw new BadRequestException(
        'Bạn đang có ca làm việc đang mở. Vui lòng đóng ca hiện tại trước.',
      );
    }

    return this.prisma.shift.create({
      data: {
        userId,
        openingCash: new Decimal(dto.openingCash),
        status: ShiftStatus.OPEN,
      },
      include: {
        user: { select: { id: true, fullName: true } },
      },
    });
  }

  async closeShift(shiftId: string, dto: CloseShiftDto, userId: string) {
    const shift = await this.prisma.shift.findFirst({
      where: { id: shiftId, userId, status: ShiftStatus.OPEN },
    });

    if (!shift) {
      throw new NotFoundException(
        `Không tìm thấy ca làm việc đang mở với id ${shiftId}`,
      );
    }

    const openingCash = new Decimal(shift.openingCash);
    const totalCashSales = new Decimal(shift.totalCashSales);
    const closingCash = new Decimal(dto.closingCash);

    const expectedCash = openingCash.add(totalCashSales);
    const cashDifference = closingCash.sub(expectedCash);

    return this.prisma.shift.update({
      where: { id: shiftId },
      data: {
        status: ShiftStatus.CLOSED,
        closedAt: new Date(),
        closingCash,
        expectedCash,
        cashDifference,
        note: dto.note,
      },
      include: {
        user: { select: { id: true, fullName: true } },
      },
    });
  }

  async getCurrentShift(userId: string) {
    const shift = await this.prisma.shift.findFirst({
      where: { userId, status: ShiftStatus.OPEN },
      include: {
        user: { select: { id: true, fullName: true } },
      },
    });

    if (!shift) {
      throw new NotFoundException('Không có ca làm việc nào đang mở');
    }

    return shift;
  }

  async getShiftHistory(params: ShiftQueryDto) {
    const { page = 1, limit = 20, userId, dateFrom, dateTo } = params;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (userId) where.userId = userId;

    if (dateFrom || dateTo) {
      where.openedAt = {
        ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
        ...(dateTo ? { lte: new Date(dateTo) } : {}),
      };
    }

    const [data, total] = await Promise.all([
      this.prisma.shift.findMany({
        where,
        skip,
        take: limit,
        orderBy: { openedAt: 'desc' },
        include: {
          user: { select: { id: true, fullName: true } },
        },
      }),
      this.prisma.shift.count({ where }),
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

  async updateShiftSales(
    shiftId: string,
    saleAmount: Decimal,
    paymentMethod: PaymentMethod,
    tx: PrismaTransactionClient,
  ) {
    const isCash =
      paymentMethod === PaymentMethod.CASH ||
      paymentMethod === PaymentMethod.MIXED;
    const isTransfer = paymentMethod === PaymentMethod.TRANSFER;

    await tx.shift.update({
      where: { id: shiftId },
      data: {
        totalSales: { increment: saleAmount },
        orderCount: { increment: 1 },
        ...(isCash ? { totalCashSales: { increment: saleAmount } } : {}),
        ...(isTransfer ? { totalTransfer: { increment: saleAmount } } : {}),
      },
    });
  }
}
