import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';
import { landRentals } from '../../../database/schema';
import { eq, or, ilike, and, desc, asc, count, sum } from 'drizzle-orm';
import { CreateLandRentalDto, UpdateLandRentalDto, LandRentalQueryDto } from '../dto';
import { PaginatedResponseDto } from '../../../common/dto';
import { AttachmentsService } from '../../attachments/attachments.service';

@Injectable()
export class LandRentalService {
  constructor(
    private readonly database: DatabaseService,
    private readonly attachmentsSvc: AttachmentsService,
  ) {}

  async create(dto: CreateLandRentalDto) {
    const { attachments: attachmentDtos, ...rentalData } = dto;
    const data = {
      ...rentalData,
      leaseStartDate: dto.leaseStartDate.toString(),
      cnicExpiryDate: dto.cnicExpiryDate ? dto.cnicExpiryDate.toString() : null,
      leaseEndDate: dto.leaseEndDate ? dto.leaseEndDate.toString() : null,
      areaAcres: dto.areaAcres ? dto.areaAcres.toString() : null,
      yearlyRent: dto.yearlyRent.toString(),
    };
    const [record] = await this.database.db.insert(landRentals).values(data as any).returning();

    if (attachmentDtos && attachmentDtos.length > 0) {
      await this.attachmentsSvc.saveAttachments('land_rental', record.id, attachmentDtos);
    }
    
    return {
      ...record,
      areaAcres: record.areaAcres ? Number(record.areaAcres) : null,
      yearlyRent: Number(record.yearlyRent),
    };
  }

  async createBulk(dtos: CreateLandRentalDto[]) {
    if (!dtos || dtos.length === 0) return { count: 0 };
    const values = dtos.map(dto => ({
      ...dto,
      leaseStartDate: dto.leaseStartDate.toString(),
      cnicExpiryDate: dto.cnicExpiryDate ? dto.cnicExpiryDate.toString() : null,
      leaseEndDate: dto.leaseEndDate ? dto.leaseEndDate.toString() : null,
      areaAcres: dto.areaAcres ? dto.areaAcres.toString() : null,
      yearlyRent: dto.yearlyRent.toString(),
      attachments: undefined
    }));
    
    let insertedCount = 0;
    for (let i = 0; i < values.length; i += 50) {
      const chunk = values.slice(i, i + 50);
      try {
        const result = await this.database.db.insert(landRentals).values(chunk as any).onConflictDoNothing({ target: [landRentals.landOwnerCnic, landRentals.leaseStartDate] }).returning();
        insertedCount += result.length;
      } catch (e) {
      }
    }
    return { count: insertedCount };
  }

  async findAll(query: LandRentalQueryDto) {
    const { page = 1, limit = 20, search, sortBy = 'createdAt', sortOrder = 'desc', status, site } = query;
    const whereConditions = [];

    if (search) {
      whereConditions.push(
        or(
          ilike(landRentals.landOwnerName, `%${search}%`),
          ilike(landRentals.location, `%${search}%`),
          ilike(landRentals.landOwnerCnic, `%${search}%`)
        )
      );
    }
    if (status) whereConditions.push(eq(landRentals.status, status));
    if (query.siteId) whereConditions.push(eq(landRentals.siteId, query.siteId));
    if (site) whereConditions.push(ilike(landRentals.site, `%${site}%`));

    const whereClause = whereConditions.length > 0 ? and(...whereConditions) : undefined;
    const colName = (landRentals as any)[sortBy] ? sortBy : 'createdAt';
    const orderBy = sortOrder.toLowerCase() === 'asc' ? asc((landRentals as any)[colName]) : desc((landRentals as any)[colName]);

    const [data, totalResult] = await Promise.all([
      this.database.db.query.landRentals.findMany({
        where: whereClause,
        with: { site: true },
        limit: Number(limit),
        offset: (Number(page) - 1) * Number(limit),
        orderBy: [orderBy],
      }),
      this.database.db.select({ count: count() }).from(landRentals).where(whereClause),
    ]);

    const convertedData = data.map(record => ({
      ...record,
      areaAcres: record.areaAcres ? Number(record.areaAcres) : null,
      yearlyRent: Number(record.yearlyRent),
    }));

    return new PaginatedResponseDto(convertedData as any, totalResult[0].count, Number(page), Number(limit));
  }

  async findOne(id: string) {
    const l = await this.database.db.query.landRentals.findFirst({ where: eq(landRentals.id, id) });
    if (!l) throw new NotFoundException(`Land rental agreement "${id}" not found`);

    const attachments = await this.attachmentsSvc.findByEntity('land_rental', id);
    
    return {
      ...l,
      areaAcres: l.areaAcres ? Number(l.areaAcres) : null,
      yearlyRent: Number(l.yearlyRent),
      attachments,
    };
  }

  async getStats() {
    const [totalResult, activeResult, rentResult] = await Promise.all([
      this.database.db.select({ count: count() }).from(landRentals),
      this.database.db.select({ count: count() }).from(landRentals).where(eq(landRentals.status, 'active')),
      this.database.db.select({ total: sum(landRentals.yearlyRent) }).from(landRentals).where(eq(landRentals.status, 'active')),
    ]);

    return {
      totalAgreements: totalResult[0].count,
      activeRentals: activeResult[0].count,
      totalYearlyRent: Number(rentResult[0].total || 0),
    };
  }

  async update(id: string, dto: UpdateLandRentalDto) {
    await this.findOne(id);
    const { attachments: attachmentDtos, ...rentalData } = dto;
    const data: any = { ...rentalData };
    
    if (dto.cnicExpiryDate) data.cnicExpiryDate = dto.cnicExpiryDate.toString();
    if (dto.leaseEndDate) data.leaseEndDate = dto.leaseEndDate.toString();
    if (dto.areaAcres !== undefined) data.areaAcres = dto.areaAcres ? dto.areaAcres.toString() : null;
    if (dto.yearlyRent !== undefined) data.yearlyRent = dto.yearlyRent.toString();
    
    const [record] = await this.database.db.update(landRentals)
      .set(data)
      .where(eq(landRentals.id, id))
      .returning();
    
    if (attachmentDtos) {
      await this.attachmentsSvc.saveAttachments('land_rental', id, attachmentDtos);
    }

    return {
      ...record,
      areaAcres: record.areaAcres ? Number(record.areaAcres) : null,
      yearlyRent: Number(record.yearlyRent),
    };
  }

  async remove(id: string) {
    await this.findOne(id);
    const [deleted] = await this.database.db.delete(landRentals).where(eq(landRentals.id, id)).returning();
    return deleted;
  }
}
