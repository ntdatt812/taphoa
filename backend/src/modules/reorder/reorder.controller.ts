import { Body, Controller, Get, Post } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ReorderService, GeneratePODto } from './reorder.service';

@Controller('reorder')
export class ReorderController {
  constructor(private reorderService: ReorderService) {}

  @Get('suggestions')
  @Roles(UserRole.OWNER, UserRole.STOCK_KEEPER)
  getSuggestions() {
    return this.reorderService.getReorderSuggestions();
  }

  @Post('generate-po')
  @Roles(UserRole.OWNER, UserRole.STOCK_KEEPER)
  generatePO(
    @Body() dto: GeneratePODto,
    @CurrentUser('id') userId: string,
  ) {
    return this.reorderService.generateDraftPO(dto, userId);
  }
}
