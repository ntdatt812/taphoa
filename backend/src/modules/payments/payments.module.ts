import { Module } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';
import { CodeGeneratorService } from '../../common/utils/code-generator';

@Module({
  providers: [PaymentsService, CodeGeneratorService],
  controllers: [PaymentsController],
  exports: [PaymentsService],
})
export class PaymentsModule {}
