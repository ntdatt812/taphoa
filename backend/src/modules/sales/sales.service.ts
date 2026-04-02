import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import {
  PrismaClient,
  SaleStatus,
  PartyType,
  DebtTransactionType,
} from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '../../prisma/prisma.service';
import { InventoryService } from '../inventory/inventory.service';
import { CodeGeneratorService } from '../../common/utils/code-generator';
import { CreateSaleDto } from './dto/create-sale.dto';
import { SaleQueryDto } from './dto/sale-query.dto';
import { PartialReturnDto } from './dto/partial-return.dto';

type PrismaTransactionClient = Omit<
  PrismaClient,
  '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'
>;

@Injectable()
export class SalesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly inventoryService: InventoryService,
    private readonly codeGenerator: CodeGeneratorService,
  ) {}

  async findAll(params: SaleQueryDto) {
    const { page = 1, limit = 20, status, customerId, dateFrom, dateTo, createdBy } = params;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (status) where.status = status;
    if (customerId) where.customerId = customerId;
    if (createdBy) where.createdBy = createdBy;

    if (dateFrom || dateTo) {
      where.soldAt = {
        ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
        ...(dateTo ? { lte: new Date(dateTo) } : {}),
      };
    }

    const [data, total] = await Promise.all([
      this.prisma.sale.findMany({
        where,
        skip,
        take: limit,
        orderBy: { soldAt: 'desc' },
        include: {
          customer: { select: { id: true, name: true } },
          creator: { select: { id: true, fullName: true } },
          _count: { select: { items: true } },
        },
      }),
      this.prisma.sale.count({ where }),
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
    const sale = await this.prisma.sale.findUnique({
      where: { id },
      include: {
        customer: true,
        creator: { select: { id: true, fullName: true } },
        items: {
          include: {
            product: { select: { id: true, name: true, sku: true, baseUnit: true } },
            productUnit: true,
          },
        },
      },
    });

    if (!sale) {
      throw new NotFoundException(`Không tìm thấy hóa đơn với id ${id}`);
    }

    return sale;
  }

  async getToday() {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    const result = await this.prisma.sale.aggregate({
      where: {
        soldAt: { gte: startOfDay, lte: endOfDay },
        status: SaleStatus.COMPLETED,
      },
      _sum: {
        totalAmount: true,
        profit: true,
      },
      _count: { id: true },
    });

    const itemCount = await this.prisma.saleItem.aggregate({
      where: {
        sale: {
          soldAt: { gte: startOfDay, lte: endOfDay },
          status: SaleStatus.COMPLETED,
        },
      },
      _sum: { quantity: true },
    });

    return {
      totalRevenue: result._sum.totalAmount ?? new Decimal(0),
      totalProfit: result._sum.profit ?? new Decimal(0),
      orderCount: result._count.id,
      itemCount: itemCount._sum.quantity ?? new Decimal(0),
    };
  }

  async create(dto: CreateSaleDto, userId: string) {
    return this.prisma.$transaction(
      async (tx: PrismaTransactionClient) => {
        const code = await this.codeGenerator.generate('HD', tx);

        // Process each item
        interface ProcessedItem {
          productId: string;
          productUnitId: string;
          unitName: string;
          conversionRate: Decimal;
          quantity: Decimal;
          unitPrice: Decimal;
          discount: Decimal;
          baseQuantity: Decimal;
          costPriceSnapshot: Decimal;
          totalCost: Decimal;
          totalAmount: Decimal;
          profit: Decimal;
        }

        const processedItems: ProcessedItem[] = [];
        let subtotal = new Decimal(0);
        let totalCost = new Decimal(0);

        for (const item of dto.items) {
          const productUnit = await tx.productUnit.findUnique({
            where: { id: item.productUnitId },
            include: {
              product: {
                include: { inventory: true },
              },
            },
          });

          if (!productUnit) {
            throw new NotFoundException(
              `Không tìm thấy đơn vị sản phẩm ${item.productUnitId}`,
            );
          }

          const { product } = productUnit;

          if (!product.inventory) {
            throw new BadRequestException(
              `Sản phẩm ${product.name} chưa có thông tin tồn kho`,
            );
          }

          const costPriceSnapshot = new Decimal(product.inventory.costPrice);
          const conversionRate = new Decimal(productUnit.conversionRate);
          const baseQuantity = new Decimal(item.quantity).mul(conversionRate);
          const currentStock = new Decimal(product.inventory.quantity);

          if (currentStock.lessThan(baseQuantity)) {
            throw new BadRequestException(
              `Không đủ tồn kho cho sản phẩm "${product.name}". Hiện có: ${currentStock.toFixed(4)} ${product.baseUnit}, yêu cầu: ${baseQuantity.toFixed(4)} ${product.baseUnit}`,
            );
          }

          const itemTotalCost = baseQuantity.mul(costPriceSnapshot);
          const itemDiscount = new Decimal(item.discount ?? 0);
          const itemTotalAmount = new Decimal(item.quantity)
            .mul(new Decimal(item.unitPrice))
            .sub(itemDiscount);
          const itemProfit = itemTotalAmount.sub(itemTotalCost);

          subtotal = subtotal.add(new Decimal(item.quantity).mul(new Decimal(item.unitPrice)));
          totalCost = totalCost.add(itemTotalCost);

          processedItems.push({
            productId: product.id,
            productUnitId: item.productUnitId,
            unitName: productUnit.unitName,
            conversionRate,
            quantity: new Decimal(item.quantity),
            unitPrice: new Decimal(item.unitPrice),
            discount: itemDiscount,
            baseQuantity,
            costPriceSnapshot,
            totalCost: itemTotalCost,
            totalAmount: itemTotalAmount,
            profit: itemProfit,
          });
        }

        const discountAmount = new Decimal(dto.discountAmount ?? 0);
        const totalAmount = subtotal.sub(discountAmount);
        const paidAmount = new Decimal(dto.paidAmount);
        const debtAmount = totalAmount.sub(paidAmount);
        const totalProfit = totalAmount.sub(totalCost);

        // Validate debt
        if (debtAmount.greaterThan(0) && !dto.customerId) {
          throw new BadRequestException('Khách lẻ không được phép nợ');
        }

        let customer: { id: string; currentDebt: Decimal; debtLimit: Decimal } | null = null;

        if (dto.customerId && debtAmount.greaterThan(0)) {
          const found = await tx.customer.findUnique({
            where: { id: dto.customerId },
          });

          if (!found) {
            throw new NotFoundException(
              `Không tìm thấy khách hàng ${dto.customerId}`,
            );
          }

          const currentDebt = new Decimal(found.currentDebt);
          const debtLimit = new Decimal(found.debtLimit);
          const newDebt = currentDebt.add(debtAmount);

          if (debtLimit.greaterThan(0) && newDebt.greaterThan(debtLimit)) {
            throw new BadRequestException(
              `Vượt hạn mức nợ của khách hàng "${found.name}". Hạn mức: ${debtLimit}, Nợ hiện tại: ${currentDebt}, Cần thêm: ${debtAmount}`,
            );
          }

          customer = { id: found.id, currentDebt, debtLimit };
        }

        // Create the sale first (without items) to get the ID
        const sale = await tx.sale.create({
          data: {
            code,
            customerId: dto.customerId ?? null,
            status: SaleStatus.COMPLETED,
            subtotal,
            discountAmount,
            totalAmount,
            paidAmount,
            debtAmount: debtAmount.lessThan(0) ? new Decimal(0) : debtAmount,
            paymentMethod: dto.paymentMethod,
            totalCost,
            profit: totalProfit,
            note: dto.note,
            createdBy: userId,
          },
        });

        // Create items and decrease stock
        await Promise.all(
          processedItems.map(async (item) => {
            await tx.saleItem.create({
              data: {
                saleId: sale.id,
                productId: item.productId,
                productUnitId: item.productUnitId,
                unitName: item.unitName,
                conversionRate: item.conversionRate,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                discount: item.discount,
                baseQuantity: item.baseQuantity,
                costPriceSnapshot: item.costPriceSnapshot,
                totalCost: item.totalCost,
                totalAmount: item.totalAmount,
                profit: item.profit,
              },
            });

            await this.inventoryService.decreaseStock(tx, {
              productId: item.productId,
              quantity: item.baseQuantity,
              unitCost: item.costPriceSnapshot,
              transactionType: 'SALE_OUT',
              referenceType: 'Sale',
              referenceId: sale.id,
              createdBy: userId,
            });
          }),
        );

        // Handle debt
        if (debtAmount.greaterThan(0) && dto.customerId && customer) {
          const balanceBefore = customer.currentDebt;
          const balanceAfter = balanceBefore.add(debtAmount);

          await tx.debtTransaction.create({
            data: {
              partyType: PartyType.CUSTOMER,
              partyId: dto.customerId,
              transactionType: DebtTransactionType.SALE_DEBT,
              referenceType: 'Sale',
              referenceId: sale.id,
              amount: debtAmount,
              balanceBefore,
              balanceAfter,
              createdBy: userId,
            },
          });

          await tx.customer.update({
            where: { id: dto.customerId },
            data: { currentDebt: balanceAfter },
          });
        }

        return this.findSaleWithItems(tx, sale.id);
      },
      { isolationLevel: 'Serializable' },
    );
  }

  async returnSale(id: string, userId: string) {
    return this.prisma.$transaction(
      async (tx: PrismaTransactionClient) => {
        const sale = await tx.sale.findUnique({
          where: { id },
          include: {
            items: true,
          },
        });

        if (!sale) {
          throw new NotFoundException(`Không tìm thấy hóa đơn với id ${id}`);
        }

        if (sale.status !== SaleStatus.COMPLETED) {
          throw new BadRequestException(
            `Hóa đơn không ở trạng thái COMPLETED, không thể trả hàng`,
          );
        }

        // Restore stock for each item
        for (const item of sale.items) {
          await this.inventoryService.increaseStock(tx, {
            productId: item.productId,
            quantity: new Decimal(item.baseQuantity),
            unitCost: new Decimal(item.costPriceSnapshot),
            transactionType: 'SALE_RETURN',
            referenceType: 'Sale',
            referenceId: sale.id,
            createdBy: userId,
          });
        }

        // Reverse debt if any
        const debtAmount = new Decimal(sale.debtAmount);
        if (debtAmount.greaterThan(0) && sale.customerId) {
          const customer = await tx.customer.findUnique({
            where: { id: sale.customerId },
          });

          if (customer) {
            const balanceBefore = new Decimal(customer.currentDebt);
            const balanceAfter = balanceBefore.sub(debtAmount);

            await tx.debtTransaction.create({
              data: {
                partyType: PartyType.CUSTOMER,
                partyId: sale.customerId,
                transactionType: DebtTransactionType.ADJUSTMENT,
                referenceType: 'Sale',
                referenceId: sale.id,
                amount: debtAmount.neg(),
                balanceBefore,
                balanceAfter,
                createdBy: userId,
              },
            });

            await tx.customer.update({
              where: { id: sale.customerId },
              data: { currentDebt: balanceAfter },
            });
          }
        }

        await tx.sale.update({
          where: { id },
          data: { status: SaleStatus.RETURNED },
        });

        return this.findSaleWithItems(tx, id);
      },
      { isolationLevel: 'Serializable' },
    );
  }

  async partialReturn(saleId: string, dto: PartialReturnDto, userId: string) {
    return this.prisma.$transaction(
      async (tx: PrismaTransactionClient) => {
        const sale = await tx.sale.findUnique({
          where: { id: saleId },
          include: { items: true },
        });

        if (!sale) {
          throw new NotFoundException(`Không tìm thấy hóa đơn với id ${saleId}`);
        }

        if (sale.status !== SaleStatus.COMPLETED) {
          throw new BadRequestException(
            `Hóa đơn không ở trạng thái COMPLETED, không thể trả hàng`,
          );
        }

        let totalRefundAmount = new Decimal(0);
        let totalReturnCost = new Decimal(0);

        for (const returnItem of dto.items) {
          const saleItem = sale.items.find((i) => i.id === returnItem.saleItemId);

          if (!saleItem) {
            throw new NotFoundException(
              `Không tìm thấy mặt hàng ${returnItem.saleItemId} trong hoá đơn`,
            );
          }

          const originalQty = new Decimal(saleItem.quantity);
          const returnQty = new Decimal(returnItem.returnQuantity);

          if (returnQty.greaterThan(originalQty)) {
            throw new BadRequestException(
              `Số lượng trả (${returnQty}) vượt quá số lượng mua (${originalQty})`,
            );
          }

          const conversionRate = new Decimal(saleItem.conversionRate);
          const baseReturnQty = returnQty.mul(conversionRate);
          const costPriceSnapshot = new Decimal(saleItem.costPriceSnapshot);

          await this.inventoryService.increaseStock(tx, {
            productId: saleItem.productId,
            quantity: baseReturnQty,
            unitCost: costPriceSnapshot,
            transactionType: 'SALE_RETURN',
            referenceType: 'Sale',
            referenceId: sale.id,
            createdBy: userId,
          });

          // Refund = proportion of item totalAmount
          const itemTotalAmount = new Decimal(saleItem.totalAmount);
          const refundAmount = returnQty.div(originalQty).mul(itemTotalAmount);
          const returnCost = baseReturnQty.mul(costPriceSnapshot);

          totalRefundAmount = totalRefundAmount.add(refundAmount);
          totalReturnCost = totalReturnCost.add(returnCost);
        }

        // Reduce debt proportionally if any
        const saleDebt = new Decimal(sale.debtAmount);
        const saleTotalAmount = new Decimal(sale.totalAmount);
        if (saleDebt.greaterThan(0) && sale.customerId && saleTotalAmount.greaterThan(0)) {
          const debtReduction = totalRefundAmount.div(saleTotalAmount).mul(saleDebt);

          if (debtReduction.greaterThan(0)) {
            const customer = await tx.customer.findUnique({
              where: { id: sale.customerId },
            });

            if (customer) {
              const balanceBefore = new Decimal(customer.currentDebt);
              const actualReduction = debtReduction.greaterThan(balanceBefore)
                ? balanceBefore
                : debtReduction;
              const balanceAfter = balanceBefore.sub(actualReduction);

              await tx.debtTransaction.create({
                data: {
                  partyType: PartyType.CUSTOMER,
                  partyId: sale.customerId,
                  transactionType: DebtTransactionType.ADJUSTMENT,
                  referenceType: 'Sale',
                  referenceId: sale.id,
                  amount: actualReduction.neg(),
                  balanceBefore,
                  balanceAfter,
                  createdBy: userId,
                },
              });

              await tx.customer.update({
                where: { id: sale.customerId },
                data: { currentDebt: balanceAfter },
              });
            }
          }
        }

        // Update sale profit/cost to reflect the return
        const newTotalAmount = saleTotalAmount.sub(totalRefundAmount);
        const newTotalCost = new Decimal(sale.totalCost).sub(totalReturnCost);
        const newProfit = newTotalAmount.sub(newTotalCost);

        await tx.sale.update({
          where: { id: saleId },
          data: {
            totalAmount: newTotalAmount,
            totalCost: newTotalCost,
            profit: newProfit,
          },
        });

        return this.findSaleWithItems(tx, saleId);
      },
      { isolationLevel: 'Serializable' },
    );
  }

  private async findSaleWithItems(tx: PrismaTransactionClient, id: string) {
    return tx.sale.findUnique({
      where: { id },
      include: {
        customer: true,
        creator: { select: { id: true, fullName: true } },
        items: {
          include: {
            product: { select: { id: true, name: true, sku: true, baseUnit: true } },
            productUnit: true,
          },
        },
      },
    });
  }
}
