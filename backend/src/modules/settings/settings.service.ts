import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateSettingsDto } from './dto/update-settings.dto';

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSettings() {
    const existing = await this.prisma.storeSetting.findFirst();

    if (existing) {
      return existing;
    }

    return this.prisma.storeSetting.create({ data: {} });
  }

  async updateSettings(dto: UpdateSettingsDto) {
    const existing = await this.prisma.storeSetting.findFirst();

    if (existing) {
      return this.prisma.storeSetting.update({
        where: { id: existing.id },
        data: dto,
      });
    }

    return this.prisma.storeSetting.create({ data: dto });
  }
}
