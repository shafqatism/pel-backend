import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';
import { trips } from '../../../database/schema';
import { eq, or, ilike, and, desc, asc, count } from 'drizzle-orm';
import { CreateTripDto, UpdateTripDto, TripQueryDto } from '../dto';
import { PaginatedResponseDto } from '../../../common/dto';
import { AttachmentsService } from '../../attachments/attachments.service';

@Injectable()
export class TripsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly attachmentsSvc: AttachmentsService,
  ) {}

  async create(dto: CreateTripDto) {
    const { attachments: attachmentDtos, ...tripData } = dto;
    const data = {
      ...tripData,
      tripDate: dto.tripDate ? dto.tripDate.toString() : new Date().toISOString().split('T')[0],
      timeOut: dto.timeOut ? new Date(dto.timeOut) : null,
      timeIn: dto.timeIn ? new Date(dto.timeIn) : null,
      meterOut: dto.meterOut.toString(),
      meterIn: dto.meterIn ? dto.meterIn.toString() : null,
      fuelAllottedLiters: dto.fuelAllottedLiters ? dto.fuelAllottedLiters.toString() : '0',
      fuelCostPkr: dto.fuelCostPkr ? dto.fuelCostPkr.toString() : '0',
    };
    const [trip] = await this.database.db.insert(trips).values(data as any).returning();
    
    if (attachmentDtos && attachmentDtos.length > 0) {
      await this.attachmentsSvc.saveAttachments('trip', trip.id, attachmentDtos);
    }
    
    return trip;
  }

  async createBulk(dtos: CreateTripDto[]) {
    if (!dtos || dtos.length === 0) return { count: 0 };
    const values = dtos.map(dto => ({
      ...dto,
      tripDate: dto.tripDate ? dto.tripDate.toString() : new Date().toISOString().split('T')[0],
      timeOut: dto.timeOut ? new Date(dto.timeOut) : null,
      timeIn: dto.timeIn ? new Date(dto.timeIn) : null,
      meterOut: dto.meterOut?.toString() || '0',
      meterIn: dto.meterIn ? dto.meterIn.toString() : null,
      fuelAllottedLiters: dto.fuelAllottedLiters ? dto.fuelAllottedLiters.toString() : '0',
      fuelCostPkr: dto.fuelCostPkr ? dto.fuelCostPkr.toString() : '0',
      totalKm: (dto as any).totalKm ? (dto as any).totalKm.toString() : null,
      attachments: undefined
    }));
    
    let insertedCount = 0;
    for (let i = 0; i < values.length; i += 50) {
      const chunk = values.slice(i, i + 50);
      try {
        const result = await this.database.db.insert(trips).values(chunk as any).returning();
        insertedCount += result.length;
      } catch (e) {
      }
    }
    return { count: insertedCount };
  }

  async findAll(query: TripQueryDto) {
    const { page = 1, limit = 20, search, sortBy = 'createdAt', sortOrder = 'desc', vehicleId, status } = query;
    const whereConditions = [];

    if (search) {
      whereConditions.push(
        or(
          ilike(trips.destination, `%${search}%`),
          ilike(trips.driverName, `%${search}%`),
          ilike(trips.purposeOfVisit, `%${search}%`)
        )
      );
    }
    if (vehicleId) whereConditions.push(eq(trips.vehicleId, vehicleId));
    if (status) whereConditions.push(eq(trips.status, status));

    const whereClause = whereConditions.length > 0 ? and(...whereConditions) : undefined;
    
    // Validate sortBy exists on trips
    const colName = (trips as any)[sortBy] ? sortBy : 'createdAt';
    const orderBy = sortOrder.toLowerCase() === 'asc' ? asc((trips as any)[colName]) : desc((trips as any)[colName]);

    const [data, totalResult] = await Promise.all([
      this.database.db.query.trips.findMany({
        where: whereClause,
        limit: Number(limit),
        offset: (Number(page) - 1) * Number(limit),
        with: { vehicle: true },
        orderBy: [orderBy],
      }),
      this.database.db.select({ count: count() }).from(trips).where(whereClause),
    ]);

    return new PaginatedResponseDto(data as any, totalResult[0].count, Number(page), Number(limit));
  }

  async findOne(id: string) {
    const t = await this.database.db.query.trips.findFirst({
      where: eq(trips.id, id),
      with: { vehicle: true },
    });
    if (!t) throw new NotFoundException(`Trip "${id}" not found`);
    
    const attachments = await this.attachmentsSvc.findByEntity('trip', id);
    return { ...t, attachments };
  }

  async update(id: string, dto: UpdateTripDto) {
    const trip = await this.findOne(id);
    const { attachments: attachmentDtos, ...rest } = dto;
    const updateData: any = { ...rest };
    
    // Clean up empty strings to null for optional fields
    const optionalFields = ['purposeOfVisit', 'driverName', 'alternativeDriverName'];
    optionalFields.forEach(field => {
      if (updateData[field] === '') updateData[field] = null;
    });

    if (dto.tripDate) updateData.tripDate = dto.tripDate.toString();
    if (dto.timeOut) updateData.timeOut = new Date(dto.timeOut);
    if (dto.timeIn) updateData.timeIn = new Date(dto.timeIn);
    
    if (dto.meterIn !== undefined) {
      updateData.meterIn = dto.meterIn === null ? null : dto.meterIn.toString();
      if (updateData.meterIn !== null && trip.meterOut) {
        updateData.totalKm = (Number(updateData.meterIn) - Number(trip.meterOut)).toString();
      }
    }
    if (dto.meterOut !== undefined) updateData.meterOut = dto.meterOut.toString();
    if (dto.fuelAllottedLiters !== undefined) updateData.fuelAllottedLiters = dto.fuelAllottedLiters.toString();
    if (dto.fuelCostPkr !== undefined) updateData.fuelCostPkr = dto.fuelCostPkr.toString();

    const [updated] = await this.database.db.update(trips)
      .set(updateData)
      .where(eq(trips.id, id))
      .returning();
    
    if (attachmentDtos) {
      await this.attachmentsSvc.saveAttachments('trip', id, attachmentDtos);
    }
      
    return updated;
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.database.db.delete(trips).where(eq(trips.id, id));
    return { message: 'Trip deleted' };
  }
}
