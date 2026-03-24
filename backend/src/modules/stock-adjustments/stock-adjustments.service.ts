import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import {
  PrismaClient,
  StockAdjustmentType,
  StockAdjustmentStatus,
  InventoryTransactionType,
} from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '../../prisma/prisma.service';
import { InventoryService } from '../inventory/inventory.service';
import { CodeGeneratorService } from '../../common/utils/code-generator';
import { CreateStockAdjustmentDto } from './dto/create-stock-adjustment.dto';
import { StockAdjustmentQueryDto } from './dto/stock-adjustment-query.dto';

type PrismaTransactionClient = Omit<
  PrismaClient,
  '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'
>;

@Injectable()
export class StockAdjustmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly inventoryService: InventoryService,
    private readonly codeGenerator: CodeGeneratorService,
  ) {}

  async findAll(params: StockAdjustmentQueryDto) {
    const { page = 1, limit = 20, type, status } = params;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (type) where.type = type;
    if (status) where.status = status;

    const [data, total] = await Promise.all([
      this.prisma.stockAdjustment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          creator: { select: { id: true, fullName: true } },
          _count: { select: { items: true } },
        },
      }),
      this.prisma.stockAdjustment.count({ where }),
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
    const adjustment = await this.prisma.stockAdjustment.findUnique({
      where: { id },
      include: {
        creator: { select: { id: true, fullName: true } },
        items: {
          include: {
            product: {
              select: { id: true, name: true, sku: true, baseUnit: true },
            },
          },
        },
      },
    });

    if (!adjustment) {
      throw new NotFoundException(`Không tìm thấy phiếu kiểm kho với id ${id}`);
    }

    return adjustment;
  }

  async create(dto: CreateStockAdjustmentDto, userId: string) {
    return this.prisma.$transaction(async (tx: PrismaTransactionClient) => {
      const code = await this.codeGenerator.generate('DCC', tx);

      const adjustment = await tx.stockAdjustment.create({
        data: {
          code,
          type: dto.type,
          status: StockAdjustmentStatus.DRAFT,
          reason: dto.reason,
          createdBy: userId,
        },
      });

      for (const item of dto.items) {
        const inventory = await tx.inventory.findUnique({
          where: { productId: item.productId },
        });

        const systemQuantity = inventory ? new Decimal(inventory.quantity) : new Decimal(0);
        const actualQuantity = new Decimal(item.actualQuantity);
        const difference = actualQuantity.sub(systemQuantity);
        const unitCost = inventory ? new Decimal(inventory.costPrice) : new Decimal(0);

        await tx.stockAdjustmentItem.create({
          data: {
            adjustmentId: adjustment.id,
            productId: item.productId,
            systemQuantity,
            actualQuantity,
            difference,
            unitCost,
            note: item.note,
          },
        });
      }

      return tx.stockAdjustment.findUnique({
        where: { id: adjustment.id },
        include: {
          creator: { select: { id: true, fullName: true } },
          items: {
            include: {
              product: {
                select: { id: true, name: true, sku: true, baseUnit: true },
              },
            },
          },
        },
      });
    });
  }

  async confirm(id: string, userId: string) {
    return this.prisma.$transaction(
      async (tx: PrismaTransactionClient) => {
        const adjustment = await tx.stockAdjustment.findUnique({
          where: { id },
          include: { items: true },
        });

        if (!adjustment) {
          throw new NotFoundException(`Không tìm thấy phiếu kiểm kho với id ${id}`);
        }

        if (adjustment.status !== StockAdjustmentStatus.DRAFT) {
          throw new BadRequestException(
            `Phiếu kiểm kho không ở trạng thái DRAFT, không thể xác nhận`,
          );
        }

        for (const item of adjustment.items) {
          const difference = new Decimal(item.difference);

          if (difference.isZero()) continue;

          if (difference.greaterThan(0)) {
            const transactionType: InventoryTransactionType =
              adjustment.type === StockAdjustmentType.STOCKTAKE
                ? InventoryTransactionType.STOCKTAKE
                : InventoryTransactionType.ADJUSTMENT_IN;

            await this.inventoryService.increaseStock(tx, {
              productId: item.productId,
              quantity: difference,
              unitCost: new Decimal(item.unitCost),
              transactionType,
              referenceType: 'StockAdjustment',
              referenceId: adjustment.id,
              createdBy: userId,
              note: item.note ?? undefined,
            });
          } else {
            const transactionType: InventoryTransactionType =
              adjustment.type === StockAdjustmentType.STOCKTAKE
                ? InventoryTransactionType.STOCKTAKE
                : InventoryTransactionType.ADJUSTMENT_OUT;

            await this.inventoryService.decreaseStock(tx, {
              productId: item.productId,
              quantity: difference.abs(),
              unitCost: new Decimal(item.unitCost),
              transactionType,
              referenceType: 'StockAdjustment',
              referenceId: adjustment.id,
              createdBy: userId,
              note: item.note ?? undefined,
            });
          }
        }

        return tx.stockAdjustment.update({
          where: { id },
          data: {
            status: StockAdjustmentStatus.CONFIRMED,
            confirmedAt: new Date(),
          },
          include: {
            creator: { select: { id: true, fullName: true } },
            items: {
              include: {
                product: {
                  select: { id: true, name: true, sku: true, baseUnit: true },
                },
              },
            },
          },
        });
      },
      { isolationLevel: 'Serializable' },
    );
  }

  async cancel(id: string) {
    const adjustment = await this.prisma.stockAdjustment.findUnique({
      where: { id },
    });

    if (!adjustment) {
      throw new NotFoundException(`Không tìm thấy phiếu kiểm kho với id ${id}`);
    }

    if (adjustment.status !== StockAdjustmentStatus.DRAFT) {
      throw new BadRequestException(
        `Chỉ có thể huỷ phiếu kiểm kho ở trạng thái DRAFT`,
      );
    }

    return this.prisma.stockAdjustment.update({
      where: { id },
      data: { status: StockAdjustmentStatus.CANCELLED },
    });
  }
}
