import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PurchaseOrderStatus } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '../../prisma/prisma.service';
import { InventoryService } from '../inventory/inventory.service';
import { CodeGeneratorService } from '../../common/utils/code-generator';
import { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto';
import { UpdatePurchaseOrderDto } from './dto/update-purchase-order.dto';
import { PurchaseOrderQueryDto } from './dto/purchase-order-query.dto';

@Injectable()
export class PurchaseOrdersService {
  constructor(
    private prisma: PrismaService,
    private inventoryService: InventoryService,
    private codeGenerator: CodeGeneratorService,
  ) {}

  async findAll(params: PurchaseOrderQueryDto) {
    const { page = 1, limit = 20, status, supplierId, dateFrom, dateTo } = params;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (status) {
      where.status = status;
    }

    if (supplierId) {
      where.supplierId = supplierId;
    }

    if (dateFrom || dateTo) {
      where.orderDate = {
        ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
        ...(dateTo ? { lte: new Date(dateTo) } : {}),
      };
    }

    const [data, total] = await Promise.all([
      this.prisma.purchaseOrder.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          supplier: { select: { id: true, name: true } },
          creator: { select: { id: true, fullName: true } },
          _count: { select: { items: true } },
        },
      }),
      this.prisma.purchaseOrder.count({ where }),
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
    const po = await this.prisma.purchaseOrder.findUnique({
      where: { id },
      include: {
        supplier: true,
        creator: { select: { id: true, fullName: true } },
        items: {
          include: {
            product: { select: { id: true, name: true, sku: true, baseUnit: true } },
            productUnit: { select: { id: true, unitName: true, conversionRate: true } },
          },
        },
      },
    });

    if (!po) {
      throw new NotFoundException(`Đơn nhập hàng với id ${id} không tồn tại`);
    }

    return po;
  }

  async create(dto: CreatePurchaseOrderDto, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const code = await this.codeGenerator.generateCode('PO');

      const paidAmount = new Decimal(dto.paidAmount ?? 0);

      // Resolve product units and compute item amounts
      const itemsData: Array<{
        productId: string;
        productUnitId: string;
        unitName: string;
        conversionRate: Decimal;
        quantity: Decimal;
        unitPrice: Decimal;
        baseQuantity: Decimal;
        baseUnitCost: Decimal;
        totalAmount: Decimal;
      }> = [];

      let totalAmount = new Decimal(0);

      for (const item of dto.items) {
        const productUnit = await tx.productUnit.findUnique({
          where: { id: item.productUnitId },
        });

        if (!productUnit) {
          throw new NotFoundException(
            `Đơn vị sản phẩm với id ${item.productUnitId} không tồn tại`,
          );
        }

        const quantity = new Decimal(item.quantity);
        const unitPrice = new Decimal(item.unitPrice);
        const conversionRate = new Decimal(productUnit.conversionRate);

        const baseQuantity = quantity.mul(conversionRate);
        const baseUnitCost = unitPrice.div(conversionRate);
        const itemTotal = quantity.mul(unitPrice);

        totalAmount = totalAmount.add(itemTotal);

        itemsData.push({
          productId: item.productId,
          productUnitId: item.productUnitId,
          unitName: productUnit.unitName,
          conversionRate,
          quantity,
          unitPrice,
          baseQuantity,
          baseUnitCost,
          totalAmount: itemTotal,
        });
      }

      const debtAmount = totalAmount.sub(paidAmount);

      const po = await tx.purchaseOrder.create({
        data: {
          code,
          supplierId: dto.supplierId,
          status: PurchaseOrderStatus.DRAFT,
          totalAmount,
          paidAmount,
          debtAmount,
          note: dto.note,
          orderDate: new Date(dto.orderDate),
          createdBy: userId,
          items: {
            create: itemsData.map((i) => ({
              productId: i.productId,
              productUnitId: i.productUnitId,
              unitName: i.unitName,
              conversionRate: i.conversionRate,
              quantity: i.quantity,
              unitPrice: i.unitPrice,
              baseQuantity: i.baseQuantity,
              baseUnitCost: i.baseUnitCost,
              totalAmount: i.totalAmount,
            })),
          },
        },
        include: {
          supplier: { select: { id: true, name: true } },
          items: true,
        },
      });

      return po;
    });
  }

  async update(id: string, dto: UpdatePurchaseOrderDto) {
    const po = await this.findById(id);

    if (po.status !== PurchaseOrderStatus.DRAFT) {
      throw new BadRequestException(
        'Chỉ có thể cập nhật đơn nhập hàng ở trạng thái DRAFT',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      // Delete old items and recreate if items provided
      let totalAmount = new Decimal(po.totalAmount);
      const paidAmount = new Decimal(dto.paidAmount ?? po.paidAmount);

      if (dto.items) {
        await tx.purchaseOrderItem.deleteMany({
          where: { purchaseOrderId: id },
        });

        totalAmount = new Decimal(0);

        const itemsData: Array<{
          productId: string;
          productUnitId: string;
          unitName: string;
          conversionRate: Decimal;
          quantity: Decimal;
          unitPrice: Decimal;
          baseQuantity: Decimal;
          baseUnitCost: Decimal;
          totalAmount: Decimal;
        }> = [];

        for (const item of dto.items) {
          const productUnit = await tx.productUnit.findUnique({
            where: { id: item.productUnitId },
          });

          if (!productUnit) {
            throw new NotFoundException(
              `Đơn vị sản phẩm với id ${item.productUnitId} không tồn tại`,
            );
          }

          const quantity = new Decimal(item.quantity);
          const unitPrice = new Decimal(item.unitPrice);
          const conversionRate = new Decimal(productUnit.conversionRate);

          const baseQuantity = quantity.mul(conversionRate);
          const baseUnitCost = unitPrice.div(conversionRate);
          const itemTotal = quantity.mul(unitPrice);

          totalAmount = totalAmount.add(itemTotal);

          itemsData.push({
            productId: item.productId,
            productUnitId: item.productUnitId,
            unitName: productUnit.unitName,
            conversionRate,
            quantity,
            unitPrice,
            baseQuantity,
            baseUnitCost,
            totalAmount: itemTotal,
          });
        }

        await tx.purchaseOrderItem.createMany({
          data: itemsData.map((i) => ({
            purchaseOrderId: id,
            productId: i.productId,
            productUnitId: i.productUnitId,
            unitName: i.unitName,
            conversionRate: i.conversionRate,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
            baseQuantity: i.baseQuantity,
            baseUnitCost: i.baseUnitCost,
            totalAmount: i.totalAmount,
          })),
        });
      }

      const debtAmount = totalAmount.sub(paidAmount);

      return tx.purchaseOrder.update({
        where: { id },
        data: {
          ...(dto.supplierId ? { supplierId: dto.supplierId } : {}),
          ...(dto.orderDate ? { orderDate: new Date(dto.orderDate) } : {}),
          ...(dto.note !== undefined ? { note: dto.note } : {}),
          totalAmount,
          paidAmount,
          debtAmount,
        },
        include: {
          supplier: { select: { id: true, name: true } },
          items: true,
        },
      });
    });
  }

  async confirm(id: string) {
    const po = await this.findById(id);

    if (po.status !== PurchaseOrderStatus.DRAFT) {
      throw new BadRequestException(
        'Chỉ có thể xác nhận đơn nhập hàng ở trạng thái DRAFT',
      );
    }

    return this.prisma.purchaseOrder.update({
      where: { id },
      data: { status: PurchaseOrderStatus.CONFIRMED },
    });
  }

  async receive(id: string, userId: string) {
    return this.prisma.$transaction(
      async (tx) => {
        const po = await tx.purchaseOrder.findUnique({
          where: { id },
          include: {
            supplier: true,
            creator: { select: { id: true, fullName: true } },
            items: {
              include: {
                product: { select: { id: true, name: true, sku: true, baseUnit: true } },
                productUnit: { select: { id: true, unitName: true, conversionRate: true } },
              },
            },
          },
        });

        if (!po) {
          throw new NotFoundException(`Đơn nhập hàng với id ${id} không tồn tại`);
        }

        if (po.status !== PurchaseOrderStatus.CONFIRMED) {
          throw new BadRequestException(
            'Chỉ có thể nhận hàng khi đơn nhập ở trạng thái CONFIRMED',
          );
        }

        // Increase stock for each item
        for (const item of po.items) {
          await this.inventoryService.increaseStock(tx, {
            productId: item.productId,
            quantity: new Decimal(item.baseQuantity),
            unitCost: new Decimal(item.baseUnitCost),
            transactionType: 'PURCHASE_IN',
            referenceType: 'PurchaseOrder',
            referenceId: po.id,
            createdBy: userId,
          });
        }

        const debtAmount = new Decimal(po.debtAmount);

        if (debtAmount.greaterThan(0)) {
          const supplier = await tx.supplier.findUnique({
            where: { id: po.supplierId },
          });

          if (!supplier) {
            throw new NotFoundException(
              `Nhà cung cấp với id ${po.supplierId} không tồn tại`,
            );
          }

          const balanceBefore = new Decimal(supplier.currentDebt);
          const balanceAfter = balanceBefore.add(debtAmount);

          await tx.debtTransaction.create({
            data: {
              partyType: 'SUPPLIER',
              partyId: po.supplierId,
              transactionType: 'PURCHASE_DEBT',
              referenceType: 'PurchaseOrder',
              referenceId: po.id,
              amount: debtAmount,
              balanceBefore,
              balanceAfter,
              createdBy: userId,
            },
          });

          await tx.supplier.update({
            where: { id: po.supplierId },
            data: { currentDebt: balanceAfter },
          });
        }

        return tx.purchaseOrder.update({
          where: { id },
          data: {
            status: PurchaseOrderStatus.RECEIVED,
            receivedDate: new Date(),
          },
        });
      },
      { isolationLevel: 'Serializable' },
    );
  }

  async cancel(id: string) {
    const po = await this.findById(id);

    if (
      po.status !== PurchaseOrderStatus.DRAFT &&
      po.status !== PurchaseOrderStatus.CONFIRMED
    ) {
      throw new BadRequestException(
        'Chỉ có thể hủy đơn nhập hàng ở trạng thái DRAFT hoặc CONFIRMED',
      );
    }

    return this.prisma.purchaseOrder.update({
      where: { id },
      data: { status: PurchaseOrderStatus.CANCELLED },
    });
  }
}
