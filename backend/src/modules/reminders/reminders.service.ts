import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PartyType, DebtTransactionType } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';

export interface OverdueDebt {
  customerId: string;
  customerCode: string;
  name: string;
  phone: string | null;
  currentDebt: number;
  lastPaymentDate: Date | null;
  daysSincePayment: number;
}

export interface ReminderMessage {
  customerId: string;
  name: string;
  phone: string | null;
  currentDebt: number;
  daysSincePayment: number;
  lastPaymentDate: Date | null;
  message: string;
}

// In-memory store for last reminded timestamps (MVP - no DB migration needed)
const reminderLog = new Map<string, Date>();

@Injectable()
export class RemindersService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverdueDebts(daysOverdue = 30): Promise<OverdueDebt[]> {
    const customers = await this.prisma.customer.findMany({
      where: {
        currentDebt: { gt: new Decimal(0) },
        isActive: true,
      },
      select: {
        id: true,
        code: true,
        name: true,
        phone: true,
        currentDebt: true,
      },
      orderBy: { currentDebt: 'desc' },
    });

    const now = new Date();
    const results: OverdueDebt[] = [];

    for (const customer of customers) {
      const lastTx = await this.prisma.debtTransaction.findFirst({
        where: {
          partyType: PartyType.CUSTOMER,
          partyId: customer.id,
          transactionType: { in: [DebtTransactionType.PAYMENT_IN, DebtTransactionType.ADJUSTMENT] },
        },
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true },
      });

      const lastPaymentDate = lastTx?.createdAt ?? null;
      const refDate = lastPaymentDate ?? new Date(0);
      const daysSince = Math.floor((now.getTime() - refDate.getTime()) / (1000 * 60 * 60 * 24));

      if (daysSince >= daysOverdue) {
        results.push({
          customerId: customer.id,
          customerCode: customer.code,
          name: customer.name,
          phone: customer.phone,
          currentDebt: Number(customer.currentDebt),
          lastPaymentDate,
          daysSincePayment: lastPaymentDate ? daysSince : -1,
        });
      }
    }

    return results;
  }

  async generateReminders(daysOverdue = 30): Promise<ReminderMessage[]> {
    const overdue = await this.getOverdueDebts(daysOverdue);
    const storeName = 'Tạp Hoá Phát Đạt';

    return overdue.map((c) => ({
      customerId: c.customerId,
      name: c.name,
      phone: c.phone,
      currentDebt: c.currentDebt,
      daysSincePayment: c.daysSincePayment,
      lastPaymentDate: c.lastPaymentDate,
      message: `Kính gửi ${c.name}, cửa hàng ${storeName} xin nhắc số nợ ${c.currentDebt.toLocaleString('vi-VN')}đ. Vui lòng thanh toán sớm. Xin cảm ơn!`,
    }));
  }

  markReminded(customerId: string): { customerId: string; remindedAt: Date } {
    const remindedAt = new Date();
    reminderLog.set(customerId, remindedAt);
    return { customerId, remindedAt };
  }

  getLastRemindedAt(customerId: string): Date | null {
    return reminderLog.get(customerId) ?? null;
  }
}
