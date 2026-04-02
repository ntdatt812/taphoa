import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Query,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { LoyaltyService } from './loyalty.service';
import { AdjustPointsDto } from './dto/adjust-points.dto';
import { RedeemPointsDto } from './dto/redeem-points.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('loyalty')
export class LoyaltyController {
  constructor(private readonly loyaltyService: LoyaltyService) {}

  @Get(':customerId')
  @Roles(UserRole.OWNER, UserRole.CASHIER)
  getBalance(@Param('customerId') customerId: string) {
    return this.loyaltyService.getBalance(customerId);
  }

  @Get(':customerId/history')
  @Roles(UserRole.OWNER, UserRole.CASHIER)
  getHistory(
    @Param('customerId') customerId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.loyaltyService.getHistory(customerId, { page, limit });
  }

  @Post('redeem')
  @Roles(UserRole.OWNER, UserRole.CASHIER)
  redeemPoints(
    @Body() dto: RedeemPointsDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.loyaltyService.redeemPoints(dto, user.id);
  }

  @Post('adjust')
  @Roles(UserRole.OWNER)
  adjustPoints(
    @Body() dto: AdjustPointsDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.loyaltyService.adjustPoints(dto, user.id);
  }
}
