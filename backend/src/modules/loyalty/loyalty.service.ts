import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '../../prisma/prisma.service';
import { AdjustPointsDto } from './dto/adjust-points.dto';
import { RedeemPointsDto } from './dto/redeem-points.dto';

// Points configuration
const POINTS_PER_AMOUNT = 1000; // 1 point per 1000đ
const POINT_VALUE = 100; // 1 point = 100đ

type PrismaTransactionClient = Omit<
  PrismaClient,
  '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'
>;

@Injectable()
export class LoyaltyService {
  constructor(private readonly prisma: PrismaService) {}

  async earnPoints(
    customerId: string,
    saleId: string,
    saleAmount: Decimal,
    tx: PrismaTransactionClient,
  ): Promise<void> {
    const customer = await tx.customer.findUnique({
      where: { id: customerId },
      select: { id: true, loyaltyPoints: true },
    });

    if (!customer) return;

    const earnedPoints = Math.floor(saleAmount.toNumber() / POINTS_PER_AMOUNT);
    if (earnedPoints <= 0) return;

    const balanceBefore = customer.loyaltyPoints;
    const balanceAfter = balanceBefore + earnedPoints;

    await tx.loyaltyTransaction.create({
      data: {
        customerId,
        points: earnedPoints,
        type: 'EARN',
        referenceId: saleId,
        balanceBefore,
        balanceAfter,
        note: `Tích điểm từ hóa đơn`,
      },
    });

    await tx.customer.update({
      where: { id: customerId },
      data: { loyaltyPoints: balanceAfter },
    });
  }

  async redeemPoints(dto: RedeemPointsDto, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const customer = await tx.customer.findUnique({
        where: { id: dto.customerId },
        select: { id: true, name: true, loyaltyPoints: true },
      });

      if (!customer) {
        throw new NotFoundException(
          `Không tìm thấy khách hàng với id ${dto.customerId}`,
        );
      }

      if (customer.loyaltyPoints < dto.points) {
        throw new BadRequestException(
          `Khách hàng "${customer.name}" không đủ điểm. Hiện có: ${customer.loyaltyPoints}, yêu cầu: ${dto.points}`,
        );
      }

      const balanceBefore = customer.loyaltyPoints;
      const balanceAfter = balanceBefore - dto.points;
      const pointsValue = dto.points * POINT_VALUE;

      await tx.loyaltyTransaction.create({
        data: {
          customerId: dto.customerId,
          points: -dto.points,
          type: 'REDEEM',
          balanceBefore,
          balanceAfter,
          note: `Đổi ${dto.points} điểm lấy ${pointsValue.toLocaleString('vi-VN')}đ`,
        },
      });

      await tx.customer.update({
        where: { id: dto.customerId },
        data: { loyaltyPoints: balanceAfter },
      });

      return {
        customerId: dto.customerId,
        pointsRedeemed: dto.points,
        pointsValue,
        balanceBefore,
        balanceAfter,
      };
    });
  }

  async adjustPoints(dto: AdjustPointsDto, userId: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id: dto.customerId },
      select: { id: true, name: true, loyaltyPoints: true },
    });

    if (!customer) {
      throw new NotFoundException(
        `Không tìm thấy khách hàng với id ${dto.customerId}`,
      );
    }

    const balanceBefore = customer.loyaltyPoints;
    const balanceAfter = balanceBefore + dto.points;

    if (balanceAfter < 0) {
      throw new BadRequestException(
        `Điều chỉnh điểm không hợp lệ. Số điểm sau điều chỉnh (${balanceAfter}) không thể âm`,
      );
    }

    await this.prisma.loyaltyTransaction.create({
      data: {
        customerId: dto.customerId,
        points: dto.points,
        type: 'ADJUST',
        balanceBefore,
        balanceAfter,
        note: dto.note ?? `Điều chỉnh điểm thủ công`,
      },
    });

    return this.prisma.customer.update({
      where: { id: dto.customerId },
      data: { loyaltyPoints: balanceAfter },
      select: { id: true, name: true, loyaltyPoints: true },
    });
  }

  async getHistory(
    customerId: string,
    params: { page?: number; limit?: number },
  ) {
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
      select: { id: true },
    });

    if (!customer) {
      throw new NotFoundException(
        `Không tìm thấy khách hàng với id ${customerId}`,
      );
    }

    const { page = 1, limit = 20 } = params;
    const skip = (page - 1) * limit;

    const where = { customerId };

    const [data, total] = await Promise.all([
      this.prisma.loyaltyTransaction.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.loyaltyTransaction.count({ where }),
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

  async getBalance(customerId: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
      select: { id: true, name: true, loyaltyPoints: true },
    });

    if (!customer) {
      throw new NotFoundException(
        `Không tìm thấy khách hàng với id ${customerId}`,
      );
    }

    return {
      customerId: customer.id,
      name: customer.name,
      loyaltyPoints: customer.loyaltyPoints,
      pointsValue: customer.loyaltyPoints * POINT_VALUE,
    };
  }
}
