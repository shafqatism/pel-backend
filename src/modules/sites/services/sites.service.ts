import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';
import { projectSites, siteFieldOfficers } from '../../../database/schema';
import { eq, or, ilike, and, desc, asc, count, inArray } from 'drizzle-orm';
import { CreateSiteDto, UpdateSiteDto, SiteQueryDto } from '../dto';
import { PaginatedResponseDto } from '../../../common/dto';
import { AttachmentsService } from '../../attachments/attachments.service';

@Injectable()
export class SitesService {
  constructor(
    private readonly database: DatabaseService,
    private readonly attachmentsSvc: AttachmentsService,
  ) {}

  async create(dto: CreateSiteDto) {
    const { attachments: attachmentDtos, fieldOfficerIds, ...siteData } = dto;
    const data = {
      ...siteData,
      startDate: dto.startDate ? dto.startDate.toString() : null,
    };
    const [site] = await this.database.db.insert(projectSites).values(data as any).returning();
    
    if (attachmentDtos && attachmentDtos.length > 0) {
      await this.attachmentsSvc.saveAttachments('site', site.id, attachmentDtos);
    }

    if (fieldOfficerIds && fieldOfficerIds.length > 0) {
      const fieldOfficers = fieldOfficerIds.map(empId => ({
        siteId: site.id,
        employeeId: empId,
        status: 'active'
      }));
      await this.database.db.insert(siteFieldOfficers).values(fieldOfficers as any);
    }
    
    return site;
  }

  async createBulk(dtos: CreateSiteDto[]) {
    if (!dtos || dtos.length === 0) return { count: 0 };
    const values = dtos.map(dto => ({
      ...dto,
      startDate: dto.startDate ? dto.startDate.toString() : null,
      attachments: undefined,
      fieldOfficerIds: undefined
    }));
    
    let insertedCount = 0;
    for (let i = 0; i < values.length; i += 50) {
      const chunk = values.slice(i, i + 50);
      try {
        const result = await this.database.db.insert(projectSites).values(chunk as any).onConflictDoNothing({ target: projectSites.siteName }).returning();
        insertedCount += result.length;
      } catch (e) {
      }
    }
    return { count: insertedCount };
  }

  async getDropdown() {
    const sites = await this.database.db
      .select({ id: projectSites.id, siteName: projectSites.siteName })
      .from(projectSites)
      .orderBy(asc(projectSites.siteName));
    return sites;
  }

  async findAll(query: SiteQueryDto) {
    const { page = 1, limit = 20, search, sortBy = 'siteName', sortOrder = 'asc', phase, status } = query;
    const whereConditions = [];

    if (search) {
      whereConditions.push(
        or(
          ilike(projectSites.siteName, `%${search}%`),
          ilike(projectSites.location, `%${search}%`),
          ilike(projectSites.district, `%${search}%`)
        )
      );
    }
    if (phase) whereConditions.push(eq(projectSites.phase, phase));
    if (status) whereConditions.push(eq(projectSites.status, status));

    const whereClause = whereConditions.length > 0 ? and(...whereConditions) : undefined;
    const colName = (projectSites as any)[sortBy] ? sortBy : 'siteName';
    const orderBy = sortOrder.toLowerCase() === 'asc' ? asc((projectSites as any)[colName]) : desc((projectSites as any)[colName]);

    const [data, totalResult] = await Promise.all([
      this.database.db.query.projectSites.findMany({
        where: whereClause,
        limit: Number(limit),
        offset: (Number(page) - 1) * Number(limit),
        orderBy: [orderBy],
        with: {
          project: true,
          fieldOfficers: {
            where: eq(siteFieldOfficers.status, 'active'),
            with: {
              employee: true
            }
          }
        }
      }),
      this.database.db.select({ count: count() }).from(projectSites).where(whereClause),
    ]);

    return new PaginatedResponseDto(data as any, totalResult[0].count, Number(page), Number(limit));
  }

  async findOne(id: string) {
    const site = await this.database.db.query.projectSites.findFirst({
      where: eq(projectSites.id, id),
      with: {
        fieldOfficers: {
          with: {
            employee: true
          },
          orderBy: [desc(siteFieldOfficers.assignedAt)]
        }
      }
    });
    if (!site) throw new NotFoundException(`Project Site "${id}" not found`);
    
    const attachments = await this.attachmentsSvc.findByEntity('site', id);
    return { ...site, attachments };
  }

  async getStats() {
    const [totalResult, activeProd, exploration, drilling] = await Promise.all([
      this.database.db.select({ count: count() }).from(projectSites),
      this.database.db.select({ count: count() }).from(projectSites).where(and(eq(projectSites.phase, 'production'), eq(projectSites.status, 'active'))),
      this.database.db.select({ count: count() }).from(projectSites).where(eq(projectSites.phase, 'exploration')),
      this.database.db.select({ count: count() }).from(projectSites).where(eq(projectSites.phase, 'drilling')),
    ]);

    return {
      totalSites: totalResult[0].count,
      activeProduction: activeProd[0].count,
      underExploration: exploration[0].count,
      ongoingDrilling: drilling[0].count,
    };
  }

  async update(id: string, dto: UpdateSiteDto) {
    await this.findOne(id);
    const { attachments: attachmentDtos, fieldOfficerIds, ...siteData } = dto;
    const data: any = { ...siteData };
    if (dto.startDate) data.startDate = dto.startDate.toString();
    
    const [updated] = await this.database.db.update(projectSites)
      .set(data)
      .where(eq(projectSites.id, id))
      .returning();
    
    if (attachmentDtos) {
      await this.attachmentsSvc.saveAttachments('site', id, attachmentDtos);
    }

    if (fieldOfficerIds) {
      // Get current active officers
      const currentActive = await this.database.db.select().from(siteFieldOfficers)
        .where(and(eq(siteFieldOfficers.siteId, id), eq(siteFieldOfficers.status, 'active')));
      
      const currentEmpIds = currentActive.map(o => o.employeeId);
      
      // Officers to remove
      const toRemove = currentEmpIds.filter(empId => !fieldOfficerIds.includes(empId));
      if (toRemove.length > 0) {
        await this.database.db.update(siteFieldOfficers)
          .set({ status: 'previous', unassignedAt: new Date() })
          .where(and(eq(siteFieldOfficers.siteId, id), inArray(siteFieldOfficers.employeeId, toRemove), eq(siteFieldOfficers.status, 'active')));
      }

      // Officers to add
      const toAdd = fieldOfficerIds.filter(empId => !currentEmpIds.includes(empId));
      if (toAdd.length > 0) {
        const newOfficers = toAdd.map(empId => ({
          siteId: id,
          employeeId: empId,
          status: 'active'
        }));
        await this.database.db.insert(siteFieldOfficers).values(newOfficers as any);
      }
    }
    
    return updated;
  }

  async remove(id: string) {
    await this.findOne(id);
    const [deleted] = await this.database.db.delete(projectSites).where(eq(projectSites.id, id)).returning();
    return deleted;
  }

  async getDropdownList() {
    return this.database.db.select({
      id: projectSites.id,
      siteName: projectSites.siteName,
    }).from(projectSites).where(eq(projectSites.status, 'active')).orderBy(asc(projectSites.siteName));
  }
}
