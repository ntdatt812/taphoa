import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PartyType } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';
import { SupplierQueryDto } from './dto/supplier-query.dto';

@Injectable()
export class SuppliersService {
  constructor(private prisma: PrismaService) {}

  private async generateCode(): Promise<string> {
    const prefix = 'NCC';
    const lastRecord = await this.prisma.supplier.findFirst({
      where: { code: { startsWith: prefix } },
      orderBy: { code: 'desc' },
    });
    const lastNum = lastRecord ? parseInt(lastRecord.code.replace(prefix, '')) : 0;
    return `${prefix}${String(lastNum + 1).padStart(3, '0')}`;
  }

  async findAll(params: SupplierQueryDto) {
    const { page = 1, limit = 20, search, isActive } = params;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    const [data, total] = await Promise.all([
      this.prisma.supplier.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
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

  async findById(id: string) {
    const supplier = await this.prisma.supplier.findUnique({
      where: { id },
      include: {
        purchaseOrders: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });

    if (!supplier) {
      throw new NotFoundException(`Nhà cung cấp với id ${id} không tồn tại`);
    }

    return supplier;
  }

  async create(dto: CreateSupplierDto) {
    const code = await this.generateCode();

    return this.prisma.supplier.create({
      data: {
        code,
        name: dto.name,
        phone: dto.phone,
        email: dto.email,
        address: dto.address,
        contactPerson: dto.contactPerson,
        taxCode: dto.taxCode,
        note: dto.note,
      },
    });
  }

  async update(id: string, dto: UpdateSupplierDto) {
    await this.findById(id);

    return this.prisma.supplier.update({
      where: { id },
      data: {
        name: dto.name,
        phone: dto.phone,
        email: dto.email,
        address: dto.address,
        contactPerson: dto.contactPerson,
        taxCode: dto.taxCode,
        note: dto.note,
        isActive: dto.isActive,
      },
    });
  }

  async deactivate(id: string) {
    const supplier = await this.findById(id);

    if (Number(supplier.currentDebt) !== 0) {
      throw new BadRequestException(
        'Không thể vô hiệu hóa nhà cung cấp còn công nợ',
      );
    }

    return this.prisma.supplier.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async getDebtHistory(id: string, pagination: PaginationDto) {
    await this.findById(id);

    const { page = 1, limit = 20 } = pagination;
    const skip = (page - 1) * limit;

    const where = { partyType: PartyType.SUPPLIER, partyId: id };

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
