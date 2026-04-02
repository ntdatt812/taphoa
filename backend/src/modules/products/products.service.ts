import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { CreateProductUnitDto } from './dto/create-product-unit.dto';
import { UpdateProductUnitDto } from './dto/update-product-unit.dto';
import { ProductQueryDto } from './dto/product-query.dto';
import { generateSlug } from '../../common/utils/slug';

const productInclude = {
  category: { select: { id: true, name: true, slug: true } },
  units: {
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' as const },
  },
  inventory: true,
};

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  async findAll(params: ProductQueryDto) {
    const { page = 1, limit = 20, categoryId, isActive, search } = params;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (categoryId !== undefined) where.categoryId = categoryId;
    if (isActive !== undefined) where.isActive = isActive;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } },
        { barcode: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        include: productInclude,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.product.count({ where }),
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
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: productInclude,
    });

    if (!product) {
      throw new NotFoundException(`Sản phẩm với id ${id} không tồn tại`);
    }

    return product;
  }

  async search(query: string) {
    if (!query || query.trim().length === 0) {
      return [];
    }

    const products = await this.prisma.product.findMany({
      where: {
        isActive: true,
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { sku: { contains: query, mode: 'insensitive' } },
          { barcode: { contains: query, mode: 'insensitive' } },
          {
            units: {
              some: {
                barcode: { contains: query, mode: 'insensitive' },
                isActive: true,
              },
            },
          },
        ],
      },
      include: productInclude,
      take: 20,
    });

    return products;
  }

  async create(dto: CreateProductDto) {
    const baseUnit = dto.units.find((u) => u.conversionRate === 1);
    if (!baseUnit) {
      throw new BadRequestException(
        'Phải có ít nhất 1 đơn vị với conversionRate = 1 (đơn vị cơ bản)',
      );
    }

    const slug = generateSlug(dto.name);

    const existingSlug = await this.prisma.product.findUnique({ where: { slug } });
    if (existingSlug) {
      throw new ConflictException(`Slug "${slug}" đã tồn tại`);
    }

    const existingSku = await this.prisma.product.findUnique({ where: { sku: dto.sku } });
    if (existingSku) {
      throw new ConflictException(`SKU "${dto.sku}" đã tồn tại`);
    }

    if (dto.categoryId) {
      const category = await this.prisma.category.findUnique({
        where: { id: dto.categoryId },
      });
      if (!category) {
        throw new NotFoundException(`Danh mục với id ${dto.categoryId} không tồn tại`);
      }
    }

    const product = await this.prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          sku: dto.sku,
          barcode: dto.barcode,
          name: dto.name,
          slug,
          description: dto.description,
          categoryId: dto.categoryId,
          baseUnit: dto.baseUnit,
          minStock: dto.minStock ?? 0,
          maxStock: dto.maxStock,
          units: {
            create: dto.units.map((u, index) => ({
              unitName: u.unitName,
              conversionRate: u.conversionRate,
              barcode: u.barcode,
              salePrice: u.salePrice,
              isDefault: u.isDefault ?? u.conversionRate === 1,
              isActive: true,
              sortOrder: index,
            })),
          },
        },
        include: productInclude,
      });

      await tx.inventory.create({
        data: {
          productId: created.id,
          quantity: 0,
          costPrice: 0,
          totalCostValue: 0,
        },
      });

      return created;
    });

    return this.findById(product.id);
  }

  async update(id: string, dto: UpdateProductDto) {
    await this.findById(id);

    const data: Record<string, unknown> = {};

    if (dto.name !== undefined) {
      const slug = generateSlug(dto.name);
      const existing = await this.prisma.product.findFirst({
        where: { slug, NOT: { id } },
      });
      if (existing) {
        throw new ConflictException(`Slug "${slug}" đã tồn tại`);
      }
      data.name = dto.name;
      data.slug = slug;
    }

    if (dto.sku !== undefined) {
      const existing = await this.prisma.product.findFirst({
        where: { sku: dto.sku, NOT: { id } },
      });
      if (existing) {
        throw new ConflictException(`SKU "${dto.sku}" đã tồn tại`);
      }
      data.sku = dto.sku;
    }

    if (dto.barcode !== undefined) data.barcode = dto.barcode;
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.categoryId !== undefined) data.categoryId = dto.categoryId;
    if (dto.baseUnit !== undefined) data.baseUnit = dto.baseUnit;
    if (dto.imageUrl !== undefined) data.imageUrl = dto.imageUrl;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;
    if (dto.minStock !== undefined) data.minStock = dto.minStock;
    if (dto.maxStock !== undefined) data.maxStock = dto.maxStock;

    return this.prisma.product.update({
      where: { id },
      data,
      include: productInclude,
    });
  }

  async addUnit(productId: string, dto: CreateProductUnitDto) {
    await this.findById(productId);

    const existing = await this.prisma.productUnit.findFirst({
      where: { productId, unitName: dto.unitName },
    });
    if (existing) {
      throw new ConflictException(`Đơn vị "${dto.unitName}" đã tồn tại cho sản phẩm này`);
    }

    const unitCount = await this.prisma.productUnit.count({
      where: { productId, isActive: true },
    });

    return this.prisma.productUnit.create({
      data: {
        productId,
        unitName: dto.unitName,
        conversionRate: dto.conversionRate,
        barcode: dto.barcode,
        salePrice: dto.salePrice,
        isDefault: dto.isDefault ?? false,
        isActive: true,
        sortOrder: unitCount,
      },
    });
  }

  async updateUnit(productId: string, unitId: string, dto: UpdateProductUnitDto, userId: string) {
    const unit = await this.prisma.productUnit.findFirst({
      where: { id: unitId, productId },
    });

    if (!unit) {
      throw new NotFoundException(`Đơn vị với id ${unitId} không tồn tại`);
    }

    if (dto.unitName && dto.unitName !== unit.unitName) {
      const existing = await this.prisma.productUnit.findFirst({
        where: { productId, unitName: dto.unitName, NOT: { id: unitId } },
      });
      if (existing) {
        throw new ConflictException(`Đơn vị "${dto.unitName}" đã tồn tại cho sản phẩm này`);
      }
    }

    // Check if salePrice changed - log price history
    if (dto.salePrice !== undefined) {
      const currentUnit = await this.prisma.productUnit.findUnique({ where: { id: unitId } });
      if (currentUnit && !new Decimal(currentUnit.salePrice).equals(new Decimal(dto.salePrice))) {
        await this.prisma.priceHistory.create({
          data: {
            productUnitId: unitId,
            oldPrice: currentUnit.salePrice,
            newPrice: dto.salePrice,
            changedBy: userId,
          },
        });
      }
    }

    return this.prisma.productUnit.update({
      where: { id: unitId },
      data: {
        unitName: dto.unitName,
        conversionRate: dto.conversionRate,
        barcode: dto.barcode,
        salePrice: dto.salePrice,
        isDefault: dto.isDefault,
        isActive: dto.isActive,
        sortOrder: dto.sortOrder,
      },
    });
  }

  async removeUnit(productId: string, unitId: string) {
    const unit = await this.prisma.productUnit.findFirst({
      where: { id: unitId, productId },
    });

    if (!unit) {
      throw new NotFoundException(`Đơn vị với id ${unitId} không tồn tại`);
    }

    if (Number(unit.conversionRate) === 1) {
      throw new BadRequestException('Không thể xóa đơn vị cơ bản (conversionRate = 1)');
    }

    return this.prisma.productUnit.update({
      where: { id: unitId },
      data: { isActive: false },
    });
  }

  async deactivate(id: string) {
    await this.findById(id);

    return this.prisma.product.update({
      where: { id },
      data: { isActive: false },
      include: productInclude,
    });
  }

  async importFromExcel(
    data: Array<{
      sku: string;
      name: string;
      barcode?: string;
      categoryName?: string;
      baseUnit: string;
      units: Array<{
        unitName: string;
        conversionRate: number;
        salePrice: number;
        barcode?: string;
      }>;
      initialStock?: number;
      costPrice?: number;
    }>,
    userId: string,
  ) {
    const results = { created: 0, updated: 0, errors: [] as string[] };

    for (const item of data) {
      try {
        let categoryId: string | undefined;
        if (item.categoryName) {
          const cat = await this.prisma.category.findFirst({
            where: { name: { equals: item.categoryName, mode: 'insensitive' } },
          });
          if (cat) categoryId = cat.id;
        }

        const existing = await this.prisma.product.findUnique({
          where: { sku: item.sku },
          include: { units: true },
        });

        if (existing) {
          // Update name and unit prices
          await this.prisma.product.update({
            where: { id: existing.id },
            data: {
              name: item.name,
              barcode: item.barcode ?? existing.barcode,
              categoryId: categoryId ?? existing.categoryId,
            },
          });
          for (const u of item.units) {
            const existingUnit = existing.units.find(
              (eu) => eu.unitName === u.unitName,
            );
            if (existingUnit) {
              await this.prisma.productUnit.update({
                where: { id: existingUnit.id },
                data: { salePrice: u.salePrice, barcode: u.barcode },
              });
            }
          }
          results.updated++;
        } else {
          const baseUnit =
            item.units.find((u) => u.conversionRate === 1) ?? item.units[0];
          const slug = generateSlug(item.name);

          const slugExists = await this.prisma.product.findUnique({
            where: { slug },
          });
          const finalSlug = slugExists ? `${slug}-${Date.now()}` : slug;

          await this.prisma.$transaction(async (tx) => {
            const created = await tx.product.create({
              data: {
                sku: item.sku,
                barcode: item.barcode,
                name: item.name,
                slug: finalSlug,
                categoryId,
                baseUnit: item.baseUnit || baseUnit.unitName,
                minStock: 0,
                units: {
                  create: item.units.map((u, index) => ({
                    unitName: u.unitName,
                    conversionRate: u.conversionRate,
                    barcode: u.barcode,
                    salePrice: u.salePrice,
                    isDefault: u.conversionRate === 1,
                    isActive: true,
                    sortOrder: index,
                  })),
                },
              },
            });

            await tx.inventory.create({
              data: {
                productId: created.id,
                quantity: item.initialStock ?? 0,
                costPrice: item.costPrice ?? 0,
                totalCostValue: (item.initialStock ?? 0) * (item.costPrice ?? 0),
              },
            });
          });
          results.created++;
        }
      } catch (e) {
        results.errors.push(`SKU ${item.sku}: ${(e as Error).message}`);
      }
    }

    return results;
  }

  async getPriceHistory(productId: string, unitId: string) {
    return this.prisma.priceHistory.findMany({
      where: { productUnitId: unitId, productUnit: { productId } },
      orderBy: { changedAt: 'desc' },
      take: 50,
      include: {
        user: { select: { id: true, fullName: true } },
      },
    });
  }
}
