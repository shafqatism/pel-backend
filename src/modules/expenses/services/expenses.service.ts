import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';
import { expenses } from '../../../database/schema';
import { eq, or, ilike, and, desc, asc, count, sum } from 'drizzle-orm';
import { CreateExpenseDto, UpdateExpenseDto, ExpenseQueryDto, UpdateExpenseStatusDto } from '../dto';
import { PaginatedResponseDto } from '../../../common/dto';
import { AttachmentsService } from '../../attachments/attachments.service';

@Injectable()
export class ExpensesService {
  constructor(
    private readonly database: DatabaseService,
    private readonly attachmentsSvc: AttachmentsService,
  ) {}

  async create(dto: CreateExpenseDto) {
    const { attachments: attachmentDtos, ...expenseData } = dto;
    const data = {
      ...expenseData,
      dateIncurred: dto.dateIncurred.toString(),
      amount: dto.amount.toString(),
    };
    const [expense] = await this.database.db.insert(expenses).values(data as any).returning();
    
    if (attachmentDtos && attachmentDtos.length > 0) {
      await this.attachmentsSvc.saveAttachments('expense', expense.id, attachmentDtos);
    }
    
    return {
      ...expense,
      amount: Number(expense.amount),
    };
  }

  async findAll(query: ExpenseQueryDto) {
    const { page = 1, limit = 20, search, sortBy = 'createdAt', sortOrder = 'desc', category, status, site } = query;
    const whereConditions = [];

    if (search) {
      whereConditions.push(
        or(
          ilike(expenses.title, `%${search}%`),
          ilike(expenses.description, `%${search}%`)
        )
      );
    }
    if (category) whereConditions.push(eq(expenses.category, category));
    if (status) whereConditions.push(eq(expenses.status, status));
    if (site) whereConditions.push(ilike(expenses.site, `%${site}%`));

    const whereClause = whereConditions.length > 0 ? and(...whereConditions) : undefined;
    const colName = (expenses as any)[sortBy] ? sortBy : 'createdAt';
    const orderBy = sortOrder.toLowerCase() === 'asc' ? asc((expenses as any)[colName]) : desc((expenses as any)[colName]);

    const [data, totalResult] = await Promise.all([
      this.database.db.query.expenses.findMany({
        where: whereClause,
        limit: Number(limit),
        offset: (Number(page) - 1) * Number(limit),
        orderBy: [orderBy],
      }),
      this.database.db.select({ count: count() }).from(expenses).where(whereClause),
    ]);

    const convertedData = data.map(expense => ({
      ...expense,
      amount: Number(expense.amount),
    }));

    return new PaginatedResponseDto(convertedData as any, totalResult[0].count, Number(page), Number(limit));
  }

  async findOne(id: string) {
    const e = await this.database.db.query.expenses.findFirst({ where: eq(expenses.id, id) });
    if (!e) throw new NotFoundException(`Expense "${id}" not found`);
    
    const attachments = await this.attachmentsSvc.findByEntity('expense', id);
    
    return {
      ...e,
      amount: Number(e.amount),
      attachments,
    };
  }

  async getStats() {
    const [spentResult, pendingResult, totalResult, cats] = await Promise.all([
      this.database.db.select({ total: sum(expenses.amount) }).from(expenses).where(eq(expenses.status, 'approved')),
      this.database.db.select({ total: sum(expenses.amount) }).from(expenses).where(eq(expenses.status, 'pending')),
      this.database.db.select({ total: sum(expenses.amount) }).from(expenses),
      this.database.db.select({ category: expenses.category, total: sum(expenses.amount) })
        .from(expenses)
        .where(eq(expenses.status, 'approved'))
        .groupBy(expenses.category),
    ]);

    const byCategory: Record<string, number> = {};
    cats.forEach(c => byCategory[c.category] = Number(c.total || 0));

    return {
      totalSpent: Number(spentResult[0].total || 0),
      pendingApproval: Number(pendingResult[0].total || 0),
      totalExpenditure: Number(totalResult[0].total || 0),
      byCategory,
    };
  }

  async getTrends() {
    const expensesList = await this.database.db.select()
      .from(expenses)
      .where(eq(expenses.status, 'approved'))
      .orderBy(asc(expenses.dateIncurred));

    const monthly: Record<string, number> = {};
    for (const e of expensesList) {
      const date = new Date(e.dateIncurred);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      monthly[key] = (monthly[key] || 0) + Number(e.amount);
    }

    return Object.keys(monthly).sort().map(label => ({
      month: label,
      amount: monthly[label]
    }));
  }

  async update(id: string, dto: UpdateExpenseDto) {
    await this.findOne(id);
    const { attachments: attachmentDtos, ...expenseData } = dto;
    const data: any = { ...expenseData };
    if (dto.dateIncurred) data.dateIncurred = dto.dateIncurred.toString();
    if (dto.amount !== undefined) data.amount = dto.amount.toString();
    
    const [expense] = await this.database.db.update(expenses)
      .set(data)
      .where(eq(expenses.id, id))
      .returning();
    
    if (attachmentDtos) {
      await this.attachmentsSvc.saveAttachments('expense', id, attachmentDtos);
    }
    
    return {
      ...expense,
      amount: Number(expense.amount),
    };
  }

  async updateStatus(id: string, dto: UpdateExpenseStatusDto) {
    await this.findOne(id);
    const [updated] = await this.database.db.update(expenses)
      .set({
        status: dto.status,
        remarks: dto.remarks ?? null,
      })
      .where(eq(expenses.id, id))
      .returning();
    return updated;
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.database.db.delete(expenses).where(eq(expenses.id, id));
    return { message: 'Expense deleted' };
  }
}
