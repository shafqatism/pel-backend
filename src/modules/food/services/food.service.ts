import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';
import { foodMess } from '../../../database/schema';
import { eq, or, ilike, and, desc, asc, count, sum, avg } from 'drizzle-orm';
import { CreateFoodMessDto, UpdateFoodMessDto, FoodMessQueryDto } from '../dto';
import { PaginatedResponseDto } from '../../../common/dto';
import { AttachmentsService } from '../../attachments/attachments.service';

@Injectable()
export class FoodService {
  constructor(
    private readonly database: DatabaseService,
    private readonly attachmentsSvc: AttachmentsService,
  ) {}

  async create(dto: CreateFoodMessDto) {
    const { attachments: attachmentDtos, ...foodData } = dto;
    const data = {
      ...foodData,
      date: dto.date.toString(),
      costPerHead: dto.costPerHead ? dto.costPerHead.toString() : '0',
      totalCost: (dto.totalCost ?? (Number(dto.headCount) * Number(dto.costPerHead ?? 0))).toString(),
      rating: dto.rating ? dto.rating.toString() : null,
    };
    const [record] = await this.database.db.insert(foodMess).values(data as any).returning();

    if (attachmentDtos && attachmentDtos.length > 0) {
      await this.attachmentsSvc.saveAttachments('food_mess', record.id, attachmentDtos);
    }
    
    return {
      ...record,
      costPerHead: Number(record.costPerHead),
      totalCost: Number(record.totalCost),
      rating: record.rating ? Number(record.rating) : null,
    };
  }

  async createBulk(dtos: CreateFoodMessDto[]) {
    if (!dtos || dtos.length === 0) return { count: 0 };
    const values = dtos.map(dto => ({
      ...dto,
      date: dto.date ? dto.date.toString() : new Date().toISOString().split('T')[0],
      costPerHead: dto.costPerHead ? dto.costPerHead.toString() : '0',
      totalCost: (dto.totalCost ?? (Number(dto.headCount) * Number(dto.costPerHead ?? 0))).toString(),
      rating: dto.rating ? dto.rating.toString() : null,
      attachments: undefined
    }));
    
    let insertedCount = 0;
    for (let i = 0; i < values.length; i += 50) {
      const chunk = values.slice(i, i + 50);
      try {
        const result = await this.database.db.insert(foodMess).values(chunk as any).returning();
        insertedCount += result.length;
      } catch (e) {
      }
    }
    return { count: insertedCount };
  }

  async findAll(query: FoodMessQueryDto) {
    const { page = 1, limit = 20, search, sortBy = 'date', sortOrder = 'desc', mealType, date, site } = query;
    const whereConditions = [];

    if (search) {
      whereConditions.push(
        or(
          ilike(foodMess.menuItems, `%${search}%`),
          ilike(foodMess.remarks, `%${search}%`)
        )
      );
    }
    if (mealType) whereConditions.push(eq(foodMess.mealType, mealType));
    if (date) whereConditions.push(eq(foodMess.date, date.toString()));
    if (site) whereConditions.push(ilike(foodMess.site, `%${site}%`));

    const whereClause = whereConditions.length > 0 ? and(...whereConditions) : undefined;
    const colName = (foodMess as any)[sortBy] ? sortBy : 'date';
    const orderBy = sortOrder.toLowerCase() === 'asc' ? asc((foodMess as any)[colName]) : desc((foodMess as any)[colName]);

    const [data, totalResult] = await Promise.all([
      this.database.db.query.foodMess.findMany({
        where: whereClause,
        limit: Number(limit),
        offset: (Number(page) - 1) * Number(limit),
        orderBy: [orderBy],
      }),
      this.database.db.select({ count: count() }).from(foodMess).where(whereClause),
    ]);

    const convertedData = data.map(record => ({
      ...record,
      costPerHead: Number(record.costPerHead),
      totalCost: Number(record.totalCost),
      rating: record.rating ? Number(record.rating) : null,
    }));

    return new PaginatedResponseDto(convertedData as any, totalResult[0].count, Number(page), Number(limit));
  }

  async getStats() {
    const today = new Date().toISOString().split('T')[0];

    const [todayStats, ratings, totalCostSum] = await Promise.all([
      this.database.db.select({ 
        mealsToday: sum(foodMess.headCount), 
        todayCost: sum(foodMess.totalCost) 
      }).from(foodMess).where(eq(foodMess.date, today)),
      this.database.db.select({ average: avg(foodMess.rating) }).from(foodMess),
      this.database.db.select({ total: sum(foodMess.totalCost) }).from(foodMess),
    ]);

    return {
      mealsToday: Number(todayStats[0].mealsToday || 0),
      avgRating: Math.round((Number(ratings[0].average) || 0) * 10) / 10,
      todayCost: Number(todayStats[0].todayCost || 0),
      monthlyCost: Number(totalCostSum[0].total || 0),
    };
  }

  async findOne(id: string) {
    const f = await this.database.db.query.foodMess.findFirst({ where: eq(foodMess.id, id) });
    if (!f) throw new NotFoundException(`Meal entry "${id}" not found`);

    const attachments = await this.attachmentsSvc.findByEntity('food_mess', id);
    
    return {
      ...f,
      costPerHead: Number(f.costPerHead),
      totalCost: Number(f.totalCost),
      rating: f.rating ? Number(f.rating) : null,
      attachments,
    };
  }

  async update(id: string, dto: UpdateFoodMessDto) {
    const f = await this.findOne(id);
    const { attachments: attachmentDtos, ...foodData } = dto;
    const data: any = { ...foodData };
    
    if (dto.costPerHead !== undefined) data.costPerHead = dto.costPerHead.toString();
    if (dto.totalCost !== undefined) data.totalCost = dto.totalCost.toString();
    if (dto.rating !== undefined) data.rating = dto.rating ? dto.rating.toString() : null;
    
    // Recalculate totalCost if headCount or costPerHead changed
    if (dto.headCount !== undefined || dto.costPerHead !== undefined) {
      const headCount = dto.headCount ?? f.headCount;
      const costPerHead = dto.costPerHead ?? Number(f.costPerHead);
      data.totalCost = (headCount * costPerHead).toString();
    }

    const [record] = await this.database.db.update(foodMess)
      .set(data)
      .where(eq(foodMess.id, id))
      .returning();
    
    if (attachmentDtos) {
      await this.attachmentsSvc.saveAttachments('food_mess', id, attachmentDtos);
    }

    return {
      ...record,
      costPerHead: Number(record.costPerHead),
      totalCost: Number(record.totalCost),
      rating: record.rating ? Number(record.rating) : null,
    };
  }

  async remove(id: string) {
    await this.findOne(id);
    const [deleted] = await this.database.db.delete(foodMess).where(eq(foodMess.id, id)).returning();
    return deleted;
  }
}
