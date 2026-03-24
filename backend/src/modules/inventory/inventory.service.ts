import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaClient, InventoryTransactionType } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '../../prisma/prisma.service';
import { InventoryQueryDto } from './dto/inventory-query.dto';
import { InventoryTransactionQueryDto } from './dto/inventory-transaction-query.dto';

export type PrismaTransactionClient = Omit<
  PrismaClient,
  '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'
>;

export interface StockChangeParams {
  productId: string;
  quantity: Decimal;
  unitCost: Decimal;
  transactionType: InventoryTransactionType;
  referenceType: string;
  referenceId: string;
  createdBy: string;
  note?: string;
}

@Injectable()
export class InventoryService {
  constructor(private prisma: PrismaService) {}

  async findAll(params: InventoryQueryDto) {
    const { page = 1, limit = 20, search, categoryId, lowStock } = params;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {
      product: {
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { sku: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
        ...(categoryId ? { categoryId } : {}),
      },
    };

    const [items, total] = await Promise.all([
      this.prisma.inventory.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              sku: true,
              baseUnit: true,
              minStock: true,
              units: {
                select: {
                  id: true,
                  unitName: true,
                  conversionRate: true,
                  salePrice: true,
                  isDefault: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.inventory.count({ where }),
    ]);

    const data = lowStock
      ? items.filter((inv) =>
          new Decimal(inv.quantity).lessThan(new Decimal(inv.product.minStock)),
        )
      : items;

    const filteredTotal = lowStock ? data.length : total;

    return {
      data,
      meta: {
        total: filteredTotal,
        page,
        limit,
        totalPages: Math.ceil(filteredTotal / limit),
      },
    };
  }

  async findByProductId(productId: string) {
    const inventory = await this.prisma.inventory.findUnique({
      where: { productId },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            sku: true,
            baseUnit: true,
            minStock: true,
            categoryId: true,
            units: {
              select: {
                id: true,
                unitName: true,
                conversionRate: true,
                salePrice: true,
                isDefault: true,
              },
            },
          },
        },
      },
    });

    if (!inventory) {
      throw new NotFoundException(
        `Không tìm thấy tồn kho cho sản phẩm ${productId}`,
      );
    }

    return inventory;
  }

  async getTransactions(productId: string, params: InventoryTransactionQueryDto) {
    const { page = 1, limit = 20, transactionType } = params;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = { productId };
    if (transactionType) {
      where.transactionType = transactionType;
    }

    const [data, total] = await Promise.all([
      this.prisma.inventoryTransaction.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.inventoryTransaction.count({ where }),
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

  async getLowStock() {
    const inventories = await this.prisma.inventory.findMany({
      include: {
        product: {
          select: {
            id: true,
            name: true,
            sku: true,
            baseUnit: true,
            minStock: true,
            units: {
              select: {
                id: true,
                unitName: true,
                conversionRate: true,
                salePrice: true,
                isDefault: true,
              },
            },
          },
        },
      },
    });

    return inventories.filter((inv) =>
      new Decimal(inv.quantity).lessThan(new Decimal(inv.product.minStock)),
    );
  }

  async increaseStock(tx: PrismaTransactionClient, params: StockChangeParams) {
    const { productId, quantity, unitCost, transactionType, referenceType, referenceId, createdBy, note } = params;

    const existing = await tx.inventory.findUnique({ where: { productId } });

    const oldQty = existing ? new Decimal(existing.quantity) : new Decimal(0);
    const oldCost = existing ? new Decimal(existing.costPrice) : new Decimal(0);

    const newQty = oldQty.add(quantity);

    let newAvgCost: Decimal;
    if (newQty.isZero()) {
      newAvgCost = new Decimal(0);
    } else {
      newAvgCost = oldQty.mul(oldCost).add(quantity.mul(unitCost)).div(newQty);
    }

    const newTotalCostValue = newQty.mul(newAvgCost);

    const inventory = await tx.inventory.upsert({
      where: { productId },
      create: {
        productId,
        quantity: newQty,
        costPrice: newAvgCost,
        totalCostValue: newTotalCostValue,
      },
      update: {
        quantity: newQty,
        costPrice: newAvgCost,
        totalCostValue: newTotalCostValue,
      },
    });

    await tx.inventoryTransaction.create({
      data: {
        productId,
        transactionType,
        referenceType,
        referenceId,
        quantityChange: quantity,
        unitCost,
        quantityBefore: oldQty,
        quantityAfter: newQty,
        costBefore: oldCost,
        costAfter: newAvgCost,
        note,
        createdBy,
      },
    });

    return inventory;
  }

  async decreaseStock(tx: PrismaTransactionClient, params: StockChangeParams) {
    const { productId, quantity, unitCost, transactionType, referenceType, referenceId, createdBy, note } = params;

    const existing = await tx.inventory.findUnique({ where: { productId } });

    const oldQty = existing ? new Decimal(existing.quantity) : new Decimal(0);
    const oldCost = existing ? new Decimal(existing.costPrice) : new Decimal(0);

    if (oldQty.lessThan(quantity)) {
      throw new BadRequestException(
        `Không đủ tồn kho cho sản phẩm ${productId}. Hiện có: ${oldQty}, yêu cầu: ${quantity}`,
      );
    }

    const newQty = oldQty.sub(quantity);
    const newTotalCostValue = newQty.mul(oldCost);

    const inventory = await tx.inventory.upsert({
      where: { productId },
      create: {
        productId,
        quantity: newQty,
        costPrice: oldCost,
        totalCostValue: newTotalCostValue,
      },
      update: {
        quantity: newQty,
        totalCostValue: newTotalCostValue,
      },
    });

    await tx.inventoryTransaction.create({
      data: {
        productId,
        transactionType,
        referenceType,
        referenceId,
        quantityChange: quantity.neg(),
        unitCost,
        quantityBefore: oldQty,
        quantityAfter: newQty,
        costBefore: oldCost,
        costAfter: oldCost,
        note,
        createdBy,
      },
    });

    return inventory;
  }

  async getInventoryValue() {
    const result = await this.prisma.inventory.aggregate({
      _sum: { totalCostValue: true },
    });

    return {
      totalValue: result._sum.totalCostValue ?? new Decimal(0),
    };
  }
}
