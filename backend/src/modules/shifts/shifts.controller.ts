import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Query,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { ShiftsService } from './shifts.service';
import { OpenShiftDto } from './dto/open-shift.dto';
import { CloseShiftDto } from './dto/close-shift.dto';
import { ShiftQueryDto } from './dto/shift-query.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('shifts')
export class ShiftsController {
  constructor(private readonly shiftsService: ShiftsService) {}

  @Post('open')
  @Roles(UserRole.OWNER, UserRole.CASHIER)
  openShift(
    @Body() dto: OpenShiftDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.shiftsService.openShift(dto, user.id);
  }

  @Post(':id/close')
  @Roles(UserRole.OWNER, UserRole.CASHIER)
  closeShift(
    @Param('id') id: string,
    @Body() dto: CloseShiftDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.shiftsService.closeShift(id, dto, user.id);
  }

  @Get('current')
  @Roles(UserRole.OWNER, UserRole.CASHIER)
  getCurrentShift(@CurrentUser() user: { id: string }) {
    return this.shiftsService.getCurrentShift(user.id);
  }

  @Get()
  @Roles(UserRole.OWNER)
  getShiftHistory(@Query() query: ShiftQueryDto) {
    return this.shiftsService.getShiftHistory(query);
  }
}
