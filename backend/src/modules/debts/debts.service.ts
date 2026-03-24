import { Injectable } from '@nestjs/common';
import { PartyType } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '../../prisma/prisma.service';
import { PaginationDto } from '../../common/dto/pagination.dto';

@Injectable()
export class DebtsService {
  constructor(private readonly prisma: PrismaService) {}

  async getCustomerDebts(params: PaginationDto) {
    const { page = 1, limit = 20 } = params;
    const skip = (page - 1) * limit;

    const where = {
      currentDebt: { gt: new Decimal(0) },
      isActive: true,
    };

    const [data, total] = await Promise.all([
      this.prisma.customer.findMany({
        where,
        skip,
        take: limit,
        orderBy: { currentDebt: 'desc' },
        select: {
          id: true,
          code: true,
          name: true,
          phone: true,
          currentDebt: true,
          debtLimit: true,
        },
      }),
      this.prisma.customer.count({ where }),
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

  async getSupplierDebts(params: PaginationDto) {
    const { page = 1, limit = 20 } = params;
    const skip = (page - 1) * limit;

    const where = {
      currentDebt: { gt: new Decimal(0) },
      isActive: true,
    };

    const [data, total] = await Promise.all([
      this.prisma.supplier.findMany({
        where,
        skip,
        take: limit,
        orderBy: { currentDebt: 'desc' },
        select: {
          id: true,
          code: true,
          name: true,
          phone: true,
          currentDebt: true,
        },
      }),
      this.prisma.supplier.count({ where }),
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

  async getDebtSummary() {
    const [customerResult, supplierResult] = await Promise.all([
      this.prisma.customer.aggregate({
        _sum: { currentDebt: true },
        where: { isActive: true },
      }),
      this.prisma.supplier.aggregate({
        _sum: { currentDebt: true },
        where: { isActive: true },
      }),
    ]);

    const totalCustomerDebt = customerResult._sum.currentDebt ?? new Decimal(0);
    const totalSupplierDebt = supplierResult._sum.currentDebt ?? new Decimal(0);
    const net = new Decimal(totalCustomerDebt).sub(new Decimal(totalSupplierDebt));

    return {
      totalCustomerDebt,
      totalSupplierDebt,
      net,
    };
  }

  async getTransactions(partyType: PartyType, partyId: string, pagination: PaginationDto) {
    const { page = 1, limit = 20 } = pagination;
    const skip = (page - 1) * limit;

    const where = { partyType, partyId };

    const [data, total] = await Promise.all([
      this.prisma.debtTransaction.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.debtTransaction.count({ where }),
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
