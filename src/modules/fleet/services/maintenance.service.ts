import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';
import { maintenanceRecords } from '../../../database/schema';
import { eq, or, ilike, and, desc, asc, count, inArray } from 'drizzle-orm';
import { CreateMaintenanceDto, UpdateMaintenanceDto, MaintenanceQueryDto } from '../dto';
import { PaginatedResponseDto } from '../../../common/dto';
import { AttachmentsService } from '../../attachments/attachments.service';

@Injectable()
export class MaintenanceService {
  constructor(
    private readonly database: DatabaseService,
    private readonly attachmentsSvc: AttachmentsService,
  ) {}

  async create(dto: CreateMaintenanceDto) {
    const { attachments: attachmentDtos, ...maintenanceData } = dto;
    const data = {
      ...maintenanceData,
      maintenanceDate: dto.maintenanceDate.toString(),
      nextServiceDueDate: dto.nextServiceDueDate ? dto.nextServiceDueDate.toString() : null,
      costPkr: dto.costPkr.toString(),
      odometerAtMaintenanceKm: dto.odometerAtMaintenanceKm ? dto.odometerAtMaintenanceKm.toString() : '0',
      nextServiceOdometerKm: dto.nextServiceOdometerKm ? dto.nextServiceOdometerKm.toString() : null,
    };
    const [record] = await this.database.db.insert(maintenanceRecords).values(data as any).returning();

    if (attachmentDtos && attachmentDtos.length > 0) {
      await this.attachmentsSvc.saveAttachments('maintenance_record', record.id, attachmentDtos);
    }

    return record;
  }

  async createBulk(dtos: CreateMaintenanceDto[]) {
    if (!dtos || dtos.length === 0) return { count: 0 };
    const values = dtos.map(dto => ({
      ...dto,
      maintenanceDate: dto.maintenanceDate ? dto.maintenanceDate.toString() : new Date().toISOString().split('T')[0],
      nextServiceDueDate: dto.nextServiceDueDate ? dto.nextServiceDueDate.toString() : null,
      costPkr: dto.costPkr ? dto.costPkr.toString() : '0',
      odometerAtMaintenanceKm: dto.odometerAtMaintenanceKm ? dto.odometerAtMaintenanceKm.toString() : '0',
      nextServiceOdometerKm: dto.nextServiceOdometerKm ? dto.nextServiceOdometerKm.toString() : null,
      attachments: undefined,
      documentUrls: undefined
    }));
    
    let insertedCount = 0;
    for (let i = 0; i < values.length; i += 50) {
      const chunk = values.slice(i, i + 50);
      try {
        const result = await this.database.db.insert(maintenanceRecords).values(chunk as any).returning();
        insertedCount += result.length;
      } catch (e) {
      }
    }
    return { count: insertedCount };
  }

  async findAll(query: MaintenanceQueryDto) {
    const { page = 1, limit = 10, search, sortBy = 'maintenanceDate', sortOrder = 'desc', vehicleId, type } = query;
    const whereConditions = [];

    if (search) {
      whereConditions.push(
        or(
          ilike(maintenanceRecords.description, `%${search}%`),
          ilike(maintenanceRecords.shopOrPerson, `%${search}%`)
        )
      );
    }
    if (vehicleId) whereConditions.push(eq(maintenanceRecords.vehicleId, vehicleId));
    if (type) {
      const types = type.split(',').map((t) => t.trim());
      whereConditions.push(inArray(maintenanceRecords.type, types));
    }

    const whereClause = whereConditions.length > 0 ? and(...whereConditions) : undefined;
    
    // Validate sortBy exists
    const colName = (maintenanceRecords as any)[sortBy] ? sortBy : 'maintenanceDate';
    const orderBy = sortOrder.toLowerCase() === 'asc' ? asc((maintenanceRecords as any)[colName]) : desc((maintenanceRecords as any)[colName]);

    const [data, totalResult] = await Promise.all([
      this.database.db.query.maintenanceRecords.findMany({
        where: whereClause,
        limit: Number(limit),
        offset: (Number(page) - 1) * Number(limit),
        with: { vehicle: true },
        orderBy: [orderBy],
      }),
      this.database.db.select({ count: count() }).from(maintenanceRecords).where(whereClause),
    ]);

    return new PaginatedResponseDto(data as any, totalResult[0].count, Number(page), Number(limit));
  }

  async findOne(id: string) {
    const m = await this.database.db.query.maintenanceRecords.findFirst({
      where: eq(maintenanceRecords.id, id),
      with: { vehicle: true },
    });
    if (!m) throw new NotFoundException(`Maintenance record "${id}" not found`);

    const attachments = await this.attachmentsSvc.findByEntity('maintenance_record', id);
    return { ...m, attachments };
  }

  async update(id: string, dto: UpdateMaintenanceDto) {
    await this.findOne(id);
    const { attachments: attachmentDtos, ...maintenanceData } = dto;
    const data: any = { ...maintenanceData };
    
    // Clean up empty strings to null for optional fields
    const optionalFields = ['description', 'shopOrPerson'];
    optionalFields.forEach(field => {
      if (data[field] === '') data[field] = null;
    });

    if (dto.maintenanceDate) data.maintenanceDate = dto.maintenanceDate.toString();
    if (dto.nextServiceDueDate) data.nextServiceDueDate = dto.nextServiceDueDate.toString();
    if (dto.costPkr !== undefined) data.costPkr = dto.costPkr.toString();
    if (dto.odometerAtMaintenanceKm !== undefined) data.odometerAtMaintenanceKm = dto.odometerAtMaintenanceKm.toString();
    if (dto.nextServiceOdometerKm !== undefined) data.nextServiceOdometerKm = dto.nextServiceOdometerKm.toString();
    
    const [updated] = await this.database.db.update(maintenanceRecords)
      .set(data)
      .where(eq(maintenanceRecords.id, id))
      .returning();
    
    if (attachmentDtos) {
      await this.attachmentsSvc.saveAttachments('maintenance_record', id, attachmentDtos);
    }
      
    return updated;
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.database.db.delete(maintenanceRecords).where(eq(maintenanceRecords.id, id));
    return { message: 'Maintenance record deleted' };
  }
}
