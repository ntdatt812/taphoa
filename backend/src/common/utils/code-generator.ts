import { Injectable } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';

type PrismaTransactionClient = Omit<
  PrismaClient,
  '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'
>;

@Injectable()
export class CodeGeneratorService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Generate a sequential code like HD-20260324-001 using the CodeSequence table.
   * All operations run inside a single transaction to ensure uniqueness.
   */
  async generateCode(prefix: string): Promise<string> {
    return this.prisma.$transaction(async (tx) => {
      return this.generate(prefix, tx);
    });
  }

  /**
   * Generate code within an existing transaction client.
   */
  async generate(prefix: string, tx: PrismaTransactionClient): Promise<string> {
    const today = new Date();
    // Normalize to midnight UTC to match @db.Date
    const currentDate = new Date(
      Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()),
    );

    const sequence = await tx.codeSequence.upsert({
      where: {
        prefix_currentDate: {
          prefix,
          currentDate,
        },
      },
      update: {
        currentNumber: {
          increment: 1,
        },
      },
      create: {
        prefix,
        currentDate,
        currentNumber: 1,
      },
    });

    const dateStr = this.formatDate(currentDate);
    const seq = String(sequence.currentNumber).padStart(3, '0');

    return `${prefix}-${dateStr}-${seq}`;
  }

  private formatDate(date: Date): string {
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, '0');
    const d = String(date.getUTCDate()).padStart(2, '0');
    return `${y}${m}${d}`;
  }
}
