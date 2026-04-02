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
import { PromotionsService } from './promotions.service';
import { CreatePromotionDto } from './dto/create-promotion.dto';
import { UpdatePromotionDto } from './dto/update-promotion.dto';
import { PromotionQueryDto } from './dto/promotion-query.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('promotions')
export class PromotionsController {
  constructor(private readonly promotionsService: PromotionsService) {}

  @Get()
  @Roles(UserRole.OWNER)
  findAll(@Query() query: PromotionQueryDto) {
    return this.promotionsService.findAll(query);
  }

  @Get('product/:productId')
  @Roles(UserRole.OWNER, UserRole.CASHIER)
  getActivePromotionsForProduct(@Param('productId') productId: string) {
    return this.promotionsService.getActivePromotionsForProduct(productId);
  }

  @Get(':id')
  @Roles(UserRole.OWNER)
  findById(@Param('id') id: string) {
    return this.promotionsService.findById(id);
  }

  @Post()
  @Roles(UserRole.OWNER)
  create(
    @Body() dto: CreatePromotionDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.promotionsService.create(dto, user.id);
  }

  @Patch(':id')
  @Roles(UserRole.OWNER)
  update(@Param('id') id: string, @Body() dto: UpdatePromotionDto) {
    return this.promotionsService.update(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.OWNER)
  deactivate(@Param('id') id: string) {
    return this.promotionsService.deactivate(id);
  }
}
