import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Query,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PaymentQueryDto } from './dto/payment-query.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get()
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT, UserRole.CASHIER)
  findAll(@Query() query: PaymentQueryDto) {
    return this.paymentsService.findAll(query);
  }

  @Get(':id')
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT)
  findById(@Param('id') id: string) {
    return this.paymentsService.findById(id);
  }

  @Post()
  @Roles(UserRole.OWNER, UserRole.ACCOUNTANT, UserRole.CASHIER)
  create(@Body() dto: CreatePaymentDto, @CurrentUser() user: { id: string }) {
    return this.paymentsService.create(dto, user.id);
  }
}
