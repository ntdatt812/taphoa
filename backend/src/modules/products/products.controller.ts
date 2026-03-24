import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { CreateProductUnitDto } from './dto/create-product-unit.dto';
import { UpdateProductUnitDto } from './dto/update-product-unit.dto';
import { ProductQueryDto } from './dto/product-query.dto';
import { Roles } from '../../common/decorators/roles.decorator';

@Controller('products')
export class ProductsController {
  constructor(private productsService: ProductsService) {}

  @Get()
  findAll(@Query() query: ProductQueryDto) {
    return this.productsService.findAll(query);
  }

  @Get('search')
  search(@Query('q') q: string) {
    return this.productsService.search(q);
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.productsService.findById(id);
  }

  @Post()
  @Roles(UserRole.OWNER, UserRole.STOCK_KEEPER)
  create(@Body() dto: CreateProductDto) {
    return this.productsService.create(dto);
  }

  @Patch(':id')
  @Roles(UserRole.OWNER, UserRole.STOCK_KEEPER)
  update(@Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.productsService.update(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.OWNER)
  deactivate(@Param('id') id: string) {
    return this.productsService.deactivate(id);
  }

  @Post(':id/units')
  @Roles(UserRole.OWNER)
  addUnit(@Param('id') id: string, @Body() dto: CreateProductUnitDto) {
    return this.productsService.addUnit(id, dto);
  }

  @Patch(':id/units/:unitId')
  @Roles(UserRole.OWNER)
  updateUnit(
    @Param('id') id: string,
    @Param('unitId') unitId: string,
    @Body() dto: UpdateProductUnitDto,
  ) {
    return this.productsService.updateUnit(id, unitId, dto);
  }

  @Delete(':id/units/:unitId')
  @Roles(UserRole.OWNER)
  removeUnit(@Param('id') id: string, @Param('unitId') unitId: string) {
    return this.productsService.removeUnit(id, unitId);
  }
}
