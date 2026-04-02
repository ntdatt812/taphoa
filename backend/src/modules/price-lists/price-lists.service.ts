import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCustomerGroupDto } from './dto/create-customer-group.dto';
import { BulkPriceRulesDto } from './dto/bulk-price-rules.dto';

@Injectable()
export class PriceListsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllGroups() {
    return this.prisma.customerGroup.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        _count: { select: { customers: true, priceRules: true } },
      },
    });
  }

  async createGroup(dto: CreateCustomerGroupDto) {
    return this.prisma.customerGroup.create({
      data: {
        name: dto.name,
        sortOrder: dto.sortOrder ?? 0,
        isDefault: dto.isDefault ?? false,
      },
    });
  }

  async updateGroup(id: string, dto: CreateCustomerGroupDto) {
    const group = await this.prisma.customerGroup.findUnique({ where: { id } });
    if (!group) {
      throw new NotFoundException(`Không tìm thấy nhóm khách hàng với id ${id}`);
    }

    return this.prisma.customerGroup.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.sortOrder !== undefined && { sortOrder: dto.sortOrder }),
        ...(dto.isDefault !== undefined && { isDefault: dto.isDefault }),
      },
    });
  }

  async deleteGroup(id: string) {
    const group = await this.prisma.customerGroup.findUnique({
      where: { id },
      include: { _count: { select: { customers: true } } },
    });

    if (!group) {
      throw new NotFoundException(`Không tìm thấy nhóm khách hàng với id ${id}`);
    }

    if (group._count.customers > 0) {
      throw new BadRequestException(
        `Không thể xóa nhóm khách hàng đang có ${group._count.customers} khách hàng`,
      );
    }

    return this.prisma.customerGroup.delete({ where: { id } });
  }

  async findRulesByGroup(groupId: string) {
    const group = await this.prisma.customerGroup.findUnique({ where: { id: groupId } });
    if (!group) {
      throw new NotFoundException(`Không tìm thấy nhóm khách hàng với id ${groupId}`);
    }

    return this.prisma.priceRule.findMany({
      where: { customerGroupId: groupId },
      include: {
        productUnit: {
          include: {
            product: { select: { id: true, name: true, sku: true } },
          },
        },
      },
    });
  }

  async upsertRules(dto: BulkPriceRulesDto) {
    const group = await this.prisma.customerGroup.findUnique({
      where: { id: dto.customerGroupId },
    });
    if (!group) {
      throw new NotFoundException(
        `Không tìm thấy nhóm khách hàng với id ${dto.customerGroupId}`,
      );
    }

    const upsertOps = dto.rules.map((rule) =>
      this.prisma.priceRule.upsert({
        where: {
          customerGroupId_productUnitId: {
            customerGroupId: dto.customerGroupId,
            productUnitId: rule.productUnitId,
          },
        },
        update: { price: rule.price },
        create: {
          customerGroupId: dto.customerGroupId,
          productUnitId: rule.productUnitId,
          price: rule.price,
        },
      }),
    );

    return Promise.all(upsertOps);
  }

  async deleteRule(id: string) {
    const rule = await this.prisma.priceRule.findUnique({ where: { id } });
    if (!rule) {
      throw new NotFoundException(`Không tìm thấy quy tắc giá với id ${id}`);
    }

    return this.prisma.priceRule.delete({ where: { id } });
  }

  async getPriceForCustomer(
    customerId: string,
    productUnitId: string,
  ): Promise<{ price: number | null; source: 'custom' | 'default' }> {
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
      select: { customerGroupId: true },
    });

    if (!customer) {
      throw new NotFoundException(`Không tìm thấy khách hàng với id ${customerId}`);
    }

    if (!customer.customerGroupId) {
      return { price: null, source: 'default' };
    }

    const rule = await this.prisma.priceRule.findUnique({
      where: {
        customerGroupId_productUnitId: {
          customerGroupId: customer.customerGroupId,
          productUnitId,
        },
      },
    });

    if (!rule) {
      return { price: null, source: 'default' };
    }

    return { price: Number(rule.price), source: 'custom' };
  }
}
