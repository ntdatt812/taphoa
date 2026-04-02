import { Controller, Get, Post, Param, Query, ParseIntPipe, DefaultValuePipe } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { RemindersService } from './reminders.service';
import { Roles } from '../../common/decorators/roles.decorator';

@Controller('reminders')
export class RemindersController {
  constructor(private readonly remindersService: RemindersService) {}

  @Get('overdue')
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT)
  getOverdue(
    @Query('days', new DefaultValuePipe(30), ParseIntPipe) days: number,
  ) {
    return this.remindersService.getOverdueDebts(days);
  }

  @Get('generate')
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT)
  generate(
    @Query('days', new DefaultValuePipe(30), ParseIntPipe) days: number,
  ) {
    return this.remindersService.generateReminders(days);
  }

  @Post(':customerId/mark')
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT)
  markReminded(@Param('customerId') customerId: string) {
    return this.remindersService.markReminded(customerId);
  }
}
