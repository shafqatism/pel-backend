import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';
import { fuelLogs } from '../../../database/schema';
import { eq, or, ilike, and, desc, asc, count, sum } from 'drizzle-orm';
import { CreateFuelLogDto, UpdateFuelLogDto, FuelQueryDto } from '../dto';
import { PaginatedResponseDto } from '../../../common/dto';
import { AttachmentsService } from '../../attachments/attachments.service';

@Injectable()
export class FuelService {
  constructor(
    private readonly database: DatabaseService,
    private readonly attachmentsSvc: AttachmentsService,
  ) {}

  async create(dto: CreateFuelLogDto) {
    const { attachments: attachmentDtos, ...fuelData } = dto;
    const data = {
      ...fuelData,
      date: dto.date ? dto.date.toString() : new Date().toISOString().split('T')[0],
      quantityLiters: dto.quantityLiters.toString(),
      ratePerLiter: dto.ratePerLiter.toString(),
      totalCost: dto.totalCost.toString(),
      odometerReading: dto.odometerReading.toString(),
    };
    const [fuelLog] = await this.database.db.insert(fuelLogs).values(data as any).returning();

    if (attachmentDtos && attachmentDtos.length > 0) {
      await this.attachmentsSvc.saveAttachments('fuel_log', fuelLog.id, attachmentDtos);
    }

    return {
      ...fuelLog,
      quantityLiters: Number(fuelLog.quantityLiters),
      ratePerLiter: Number(fuelLog.ratePerLiter),
      totalCost: Number(fuelLog.totalCost),
      odometerReading: Number(fuelLog.odometerReading),
    };
  }

  async findAll(query: FuelQueryDto) {
    const { page = 1, limit = 20, search, sortBy = 'createdAt', sortOrder = 'desc', vehicleId } = query;
    const whereConditions = [];

    if (search) whereConditions.push(ilike(fuelLogs.stationName, `%${search}%`));
    if (vehicleId) whereConditions.push(eq(fuelLogs.vehicleId, vehicleId));

    const whereClause = whereConditions.length > 0 ? and(...whereConditions) : undefined;
    
    const colName = (fuelLogs as any)[sortBy] ? sortBy : 'createdAt';
    const orderBy = sortOrder.toLowerCase() === 'asc' ? asc((fuelLogs as any)[colName]) : desc((fuelLogs as any)[colName]);

    const [data, totalResult] = await Promise.all([
      this.database.db.query.fuelLogs.findMany({
        where: whereClause,
        limit: Number(limit),
        offset: (Number(page) - 1) * Number(limit),
        with: { vehicle: true },
        orderBy: [orderBy],
      }),
      this.database.db.select({ count: count() }).from(fuelLogs).where(whereClause),
    ]);

    const convertedData = data.map((log) => ({
      ...log,
      quantityLiters: Number(log.quantityLiters),
      ratePerLiter: Number(log.ratePerLiter),
      totalCost: Number(log.totalCost),
      odometerReading: Number(log.odometerReading),
    }));

    return new PaginatedResponseDto(convertedData, totalResult[0].count, Number(page), Number(limit));
  }

  async findOne(id: string) {
    const fuelLog = await this.database.db.query.fuelLogs.findFirst({
      where: eq(fuelLogs.id, id),
      with: { vehicle: true },
    });
    if (!fuelLog) throw new NotFoundException(`Fuel log "${id}" not found`);

    const attachments = await this.attachmentsSvc.findByEntity('fuel_log', id);

    return {
      ...fuelLog,
      quantityLiters: Number(fuelLog.quantityLiters),
      ratePerLiter: Number(fuelLog.ratePerLiter),
      totalCost: Number(fuelLog.totalCost),
      odometerReading: Number(fuelLog.odometerReading),
      attachments,
    };
  }

  async update(id: string, dto: UpdateFuelLogDto) {
    try {
      const { attachments: attachmentDtos, ...fuelData } = dto;
      const data: any = { ...fuelData };
      
      const optionalFields = ['stationName', 'receiptUrl'];
      optionalFields.forEach(field => {
        if (data[field] === '') data[field] = null;
      });

      if (dto.date) data.date = dto.date.toString();
      if (dto.quantityLiters !== undefined) data.quantityLiters = dto.quantityLiters.toString();
      if (dto.ratePerLiter !== undefined) data.ratePerLiter = dto.ratePerLiter.toString();
      if (dto.totalCost !== undefined) data.totalCost = dto.totalCost.toString();
      if (dto.odometerReading !== undefined) data.odometerReading = dto.odometerReading.toString();

      const [fuelLog] = await this.database.db.update(fuelLogs)
        .set(data)
        .where(eq(fuelLogs.id, id))
        .returning();

      if (attachmentDtos) {
        await this.attachmentsSvc.saveAttachments('fuel_log', id, attachmentDtos);
      }

      return {
        ...fuelLog,
        quantityLiters: Number(fuelLog.quantityLiters),
        ratePerLiter: Number(fuelLog.ratePerLiter),
        totalCost: Number(fuelLog.totalCost),
        odometerReading: Number(fuelLog.odometerReading),
      };
    } catch (e) {
      throw new NotFoundException(`Fuel log "${id}" not found`);
    }
  }

  async remove(id: string) {
    try {
      await this.database.db.delete(fuelLogs).where(eq(fuelLogs.id, id));
      return { message: 'Fuel log deleted' };
    } catch (e) {
      throw new NotFoundException(`Fuel log "${id}" not found`);
    }
  }

  async getStats() {
    const result = await this.database.db.select({
      totalLiters: sum(fuelLogs.quantityLiters),
      totalCost: sum(fuelLogs.totalCost),
      count: count(),
    }).from(fuelLogs);

    return {
      totalLiters: Number(result[0].totalLiters || 0),
      totalCost: Number(result[0].totalCost || 0),
      totalEntries: result[0].count,
    };
  }

  async createBulk(dtos: CreateFuelLogDto[]) {
    if (!dtos || dtos.length === 0) return { count: 0 };
    const values = dtos.map(dto => ({
      ...dto,
      date: dto.date ? dto.date.toString() : new Date().toISOString().split('T')[0],
      quantityLiters: dto.quantityLiters ? dto.quantityLiters.toString() : '0',
      ratePerLiter: dto.ratePerLiter ? dto.ratePerLiter.toString() : '0',
      totalCost: dto.totalCost ? dto.totalCost.toString() : '0',
      odometerReading: dto.odometerReading ? dto.odometerReading.toString() : '0',
      attachments: undefined
    }));
    
    let insertedCount = 0;
    for (let i = 0; i < values.length; i += 50) {
      const chunk = values.slice(i, i + 50);
      try {
        const result = await this.database.db.insert(fuelLogs).values(chunk as any).returning();
        insertedCount += result.length;
      } catch (e) {
      }
    }
    return { count: insertedCount };
  }
}
