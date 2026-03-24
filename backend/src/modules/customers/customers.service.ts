import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PartyType } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { CustomerQueryDto } from './dto/customer-query.dto';

@Injectable()
export class CustomersService {
  constructor(private prisma: PrismaService) {}

  private async generateCode(): Promise<string> {
    const prefix = 'KH';
    const lastRecord = await this.prisma.customer.findFirst({
      where: { code: { startsWith: prefix } },
      orderBy: { code: 'desc' },
    });
    const lastNum = lastRecord ? parseInt(lastRecord.code.replace(prefix, '')) : 0;
    return `${prefix}${String(lastNum + 1).padStart(3, '0')}`;
  }

  async findAll(params: CustomerQueryDto) {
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
      this.prisma.customer.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          code: true,
          name: true,
          phone: true,
          email: true,
          address: true,
          debtLimit: true,
          currentDebt: true,
          note: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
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

  async findById(id: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
      include: {
        sales: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });

    if (!customer) {
      throw new NotFoundException(`Khách hàng với id ${id} không tồn tại`);
    }

    return customer;
  }

  async create(dto: CreateCustomerDto) {
    const code = await this.generateCode();

    return this.prisma.customer.create({
      data: {
        code,
        name: dto.name,
        phone: dto.phone,
        email: dto.email,
        address: dto.address,
        debtLimit: dto.debtLimit ?? 0,
        note: dto.note,
      },
    });
  }

  async update(id: string, dto: UpdateCustomerDto) {
    await this.findById(id);

    return this.prisma.customer.update({
      where: { id },
      data: {
        name: dto.name,
        phone: dto.phone,
        email: dto.email,
        address: dto.address,
        debtLimit: dto.debtLimit,
        note: dto.note,
        isActive: dto.isActive,
      },
    });
  }

  async deactivate(id: string) {
    const customer = await this.findById(id);

    if (Number(customer.currentDebt) !== 0) {
      throw new BadRequestException(
        'Không thể vô hiệu hóa khách hàng còn công nợ',
      );
    }

    return this.prisma.customer.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async getDebtHistory(id: string, pagination: PaginationDto) {
    await this.findById(id);

    const { page = 1, limit = 20 } = pagination;
    const skip = (page - 1) * limit;

    const where = { partyType: PartyType.CUSTOMER, partyId: id };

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
