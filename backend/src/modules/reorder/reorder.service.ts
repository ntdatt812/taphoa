import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PurchaseOrdersService } from '../purchase-orders/purchase-orders.service';

export interface ReorderSuggestion {
  productId: string;
  productName: string;
  sku: string;
  currentQty: number;
  minStock: number;
  suggestedQty: number;
  defaultUnitId: string | null;
  defaultUnitName: string | null;
}

export interface GeneratePOItemDto {
  productId: string;
  productUnitId: string;
  quantity: number;
  unitPrice: number;
}

export interface GeneratePODto {
  supplierId: string;
  items: GeneratePOItemDto[];
}

@Injectable()
export class ReorderService {
  constructor(
    private prisma: PrismaService,
    private purchaseOrdersService: PurchaseOrdersService,
  ) {}

  async getReorderSuggestions(): Promise<ReorderSuggestion[]> {
    const products = await this.prisma.product.findMany({
      where: {
        isActive: true,
        minStock: { gt: 0 },
      },
      include: {
        inventory: true,
        units: {
          where: { isActive: true, conversionRate: 1 },
          take: 1,
        },
      },
    });

    return products
      .filter((p) => {
        const qty = p.inventory ? Number(p.inventory.quantity) : 0;
        return qty <= Number(p.minStock);
      })
      .map((p) => {
        const currentQty = p.inventory ? Number(p.inventory.quantity) : 0;
        const minStock = Number(p.minStock);
        const suggestedQty = Math.max(0, minStock * 3 - currentQty);
        const baseUnit = p.units[0] ?? null;
        return {
          productId: p.id,
          productName: p.name,
          sku: p.sku,
          currentQty,
          minStock,
          suggestedQty,
          defaultUnitId: baseUnit?.id ?? null,
          defaultUnitName: baseUnit?.unitName ?? null,
        };
      });
  }

  async generateDraftPO(dto: GeneratePODto, userId: string) {
    return this.purchaseOrdersService.create(
      {
        supplierId: dto.supplierId,
        orderDate: new Date().toISOString(),
        paidAmount: 0,
        items: dto.items.map((item) => ({
          productId: item.productId,
          productUnitId: item.productUnitId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
      },
      userId,
    );
  }
}
