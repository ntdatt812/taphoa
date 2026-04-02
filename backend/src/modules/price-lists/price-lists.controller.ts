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
import { PriceListsService } from './price-lists.service';
import { CreateCustomerGroupDto } from './dto/create-customer-group.dto';
import { BulkPriceRulesDto } from './dto/bulk-price-rules.dto';
import { Roles } from '../../common/decorators/roles.decorator';

@Controller('price-lists')
export class PriceListsController {
  constructor(private readonly priceListsService: PriceListsService) {}

  @Get('groups')
  @Roles(UserRole.OWNER)
  findAllGroups() {
    return this.priceListsService.findAllGroups();
  }

  @Post('groups')
  @Roles(UserRole.OWNER)
  createGroup(@Body() dto: CreateCustomerGroupDto) {
    return this.priceListsService.createGroup(dto);
  }

  @Patch('groups/:id')
  @Roles(UserRole.OWNER)
  updateGroup(@Param('id') id: string, @Body() dto: CreateCustomerGroupDto) {
    return this.priceListsService.updateGroup(id, dto);
  }

  @Delete('groups/:id')
  @Roles(UserRole.OWNER)
  deleteGroup(@Param('id') id: string) {
    return this.priceListsService.deleteGroup(id);
  }

  @Get('groups/:groupId/rules')
  @Roles(UserRole.OWNER)
  findRulesByGroup(@Param('groupId') groupId: string) {
    return this.priceListsService.findRulesByGroup(groupId);
  }

  @Post('rules/bulk')
  @Roles(UserRole.OWNER)
  upsertRules(@Body() dto: BulkPriceRulesDto) {
    return this.priceListsService.upsertRules(dto);
  }

  @Delete('rules/:id')
  @Roles(UserRole.OWNER)
  deleteRule(@Param('id') id: string) {
    return this.priceListsService.deleteRule(id);
  }

  @Get('price')
  @Roles(UserRole.OWNER, UserRole.CASHIER)
  getPriceForCustomer(
    @Query('customerId') customerId: string,
    @Query('productUnitId') productUnitId: string,
  ) {
    return this.priceListsService.getPriceForCustomer(customerId, productUnitId);
  }
}
