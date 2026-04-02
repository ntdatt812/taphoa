import { Injectable, NotFoundException } from '@nestjs/common';
import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateBatchDto } from './dto/create-batch.dto';
import { BatchQueryDto } from './dto/batch-query.dto';

@Injectable()
export class BatchesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateBatchDto, userId: string) {
    const product = await this.prisma.product.findUnique({
      where: { id: dto.productId },
    });

    if (!product) {
      throw new NotFoundException(
        `Không tìm thấy sản phẩm với id ${dto.productId}`,
      );
    }

    return this.prisma.productBatch.create({
      data: {
        productId: dto.productId,
        batchNumber: dto.batchNumber ?? null,
        quantity: new Decimal(dto.quantity),
        costPrice: new Decimal(dto.costPrice),
        expiryDate: new Date(dto.expiryDate),
        createdBy: userId,
      },
      include: {
        product: { select: { id: true, name: true, sku: true } },
        creator: { select: { id: true, fullName: true } },
      },
    });
  }

  async findByProduct(productId: string) {
    return this.prisma.productBatch.findMany({
      where: { productId },
      orderBy: { expiryDate: 'asc' },
      include: {
        product: { select: { id: true, name: true, sku: true } },
        creator: { select: { id: true, fullName: true } },
      },
    });
  }

  async getExpiringBatches(daysAhead: number) {
    const now = new Date();
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() + daysAhead);

    return this.prisma.productBatch.findMany({
      where: {
        expiryDate: {
          gte: now,
          lte: cutoff,
        },
      },
      orderBy: { expiryDate: 'asc' },
      include: {
        product: { select: { id: true, name: true, sku: true } },
        creator: { select: { id: true, fullName: true } },
      },
    });
  }

  async getExpiredBatches() {
    const now = new Date();

    return this.prisma.productBatch.findMany({
      where: {
        expiryDate: { lt: now },
      },
      orderBy: { expiryDate: 'asc' },
      include: {
        product: { select: { id: true, name: true, sku: true } },
        creator: { select: { id: true, fullName: true } },
      },
    });
  }

  async findAll(params: BatchQueryDto) {
    const { page = 1, limit = 20, productId, expiryBefore, expiryAfter } = params;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (productId) where.productId = productId;

    if (expiryBefore || expiryAfter) {
      where.expiryDate = {
        ...(expiryAfter ? { gte: new Date(expiryAfter) } : {}),
        ...(expiryBefore ? { lte: new Date(expiryBefore) } : {}),
      };
    }

    const [data, total] = await Promise.all([
      this.prisma.productBatch.findMany({
        where,
        skip,
        take: limit,
        orderBy: { expiryDate: 'asc' },
        include: {
          product: { select: { id: true, name: true, sku: true } },
          creator: { select: { id: true, fullName: true } },
        },
      }),
      this.prisma.productBatch.count({ where }),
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
}
