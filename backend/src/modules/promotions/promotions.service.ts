import { Injectable, NotFoundException } from '@nestjs/common';
import { PromotionType } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePromotionDto } from './dto/create-promotion.dto';
import { UpdatePromotionDto } from './dto/update-promotion.dto';
import { PromotionQueryDto } from './dto/promotion-query.dto';

@Injectable()
export class PromotionsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(params: PromotionQueryDto) {
    const { page = 1, limit = 20, isActive, type, dateFrom, dateTo } = params;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (isActive !== undefined) where.isActive = isActive;
    if (type) where.type = type;

    if (dateFrom || dateTo) {
      where.startDate = {
        ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
      };
      if (dateTo) {
        where.endDate = { lte: new Date(dateTo) };
      }
    }

    const [data, total] = await Promise.all([
      this.prisma.promotion.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: { select: { products: true } },
          creator: { select: { id: true, fullName: true } },
        },
      }),
      this.prisma.promotion.count({ where }),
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
    const promotion = await this.prisma.promotion.findUnique({
      where: { id },
      include: {
        products: {
          include: {
            product: { select: { id: true, name: true, sku: true } },
          },
        },
        creator: { select: { id: true, fullName: true } },
      },
    });

    if (!promotion) {
      throw new NotFoundException(`Không tìm thấy chương trình khuyến mãi với id ${id}`);
    }

    return promotion;
  }

  async create(dto: CreatePromotionDto, userId: string) {
    const { productIds, ...promotionData } = dto;

    return this.prisma.promotion.create({
      data: {
        name: promotionData.name,
        description: promotionData.description,
        type: promotionData.type,
        value: promotionData.value,
        buyQty: promotionData.buyQty,
        getQty: promotionData.getQty,
        minOrderAmount: promotionData.minOrderAmount,
        maxDiscount: promotionData.maxDiscount,
        startDate: new Date(promotionData.startDate),
        endDate: new Date(promotionData.endDate),
        isActive: promotionData.isActive ?? true,
        createdBy: userId,
        products: {
          create: productIds.map((productId) => ({ productId })),
        },
      },
      include: {
        products: {
          include: {
            product: { select: { id: true, name: true, sku: true } },
          },
        },
      },
    });
  }

  async update(id: string, dto: UpdatePromotionDto) {
    await this.findById(id);

    const { productIds, ...promotionData } = dto;

    return this.prisma.$transaction(async (tx) => {
      if (productIds !== undefined) {
        await tx.promotionProduct.deleteMany({ where: { promotionId: id } });
      }

      return tx.promotion.update({
        where: { id },
        data: {
          ...(promotionData.name !== undefined && { name: promotionData.name }),
          ...(promotionData.description !== undefined && { description: promotionData.description }),
          ...(promotionData.type !== undefined && { type: promotionData.type }),
          ...(promotionData.value !== undefined && { value: promotionData.value }),
          ...(promotionData.buyQty !== undefined && { buyQty: promotionData.buyQty }),
          ...(promotionData.getQty !== undefined && { getQty: promotionData.getQty }),
          ...(promotionData.minOrderAmount !== undefined && { minOrderAmount: promotionData.minOrderAmount }),
          ...(promotionData.maxDiscount !== undefined && { maxDiscount: promotionData.maxDiscount }),
          ...(promotionData.startDate !== undefined && { startDate: new Date(promotionData.startDate) }),
          ...(promotionData.endDate !== undefined && { endDate: new Date(promotionData.endDate) }),
          ...(promotionData.isActive !== undefined && { isActive: promotionData.isActive }),
          ...(productIds !== undefined && {
            products: {
              create: productIds.map((productId) => ({ productId })),
            },
          }),
        },
        include: {
          products: {
            include: {
              product: { select: { id: true, name: true, sku: true } },
            },
          },
        },
      });
    });
  }

  async deactivate(id: string) {
    await this.findById(id);

    return this.prisma.promotion.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async getActivePromotionsForProduct(productId: string) {
    const now = new Date();

    return this.prisma.promotion.findMany({
      where: {
        isActive: true,
        startDate: { lte: now },
        endDate: { gte: now },
        products: {
          some: { productId },
        },
      },
      include: {
        products: {
          include: {
            product: { select: { id: true, name: true, sku: true } },
          },
        },
      },
    });
  }

  calculateDiscount(
    promotion: { type: PromotionType; value: Decimal; buyQty: number | null; getQty: number | null; maxDiscount: Decimal | null },
    quantity: number,
    unitPrice: number,
  ): number {
    const value = new Decimal(promotion.value);
    const qty = new Decimal(quantity);
    const price = new Decimal(unitPrice);
    const lineTotal = qty.mul(price);

    switch (promotion.type) {
      case PromotionType.PERCENT_DISCOUNT: {
        const discount = lineTotal.mul(value).div(100);
        if (promotion.maxDiscount) {
          const max = new Decimal(promotion.maxDiscount);
          return discount.greaterThan(max) ? max.toNumber() : discount.toNumber();
        }
        return discount.toNumber();
      }

      case PromotionType.FIXED_DISCOUNT: {
        const discount = value;
        if (promotion.maxDiscount) {
          const max = new Decimal(promotion.maxDiscount);
          return discount.greaterThan(max) ? max.toNumber() : discount.toNumber();
        }
        return discount.greaterThan(lineTotal) ? lineTotal.toNumber() : discount.toNumber();
      }

      case PromotionType.BUY_X_GET_Y: {
        if (!promotion.buyQty || !promotion.getQty) return 0;
        const sets = Math.floor(quantity / promotion.buyQty);
        const freeQty = new Decimal(sets * promotion.getQty);
        return freeQty.mul(price).toNumber();
      }

      case PromotionType.BUNDLE: {
        const bundleDiscount = lineTotal.sub(value);
        return bundleDiscount.greaterThan(0) ? bundleDiscount.toNumber() : 0;
      }

      default:
        return 0;
    }
  }
}
