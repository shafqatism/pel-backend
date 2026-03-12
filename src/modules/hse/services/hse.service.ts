import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';
import { hseIncidents, hseAudits, hseDrills } from '../../../database/schema';
import { eq, or, ilike, and, desc, asc, count, avg } from 'drizzle-orm';
import { CreateIncidentDto, CreateAuditDto, CreateDrillDto, HseQueryDto } from '../dto';
import { AttachmentsService } from '../../attachments/attachments.service';

@Injectable()
export class HseService {
  constructor(
    private readonly database: DatabaseService,
    private readonly attachmentsSvc: AttachmentsService,
  ) {}

  // Incidents
  async createIncident(dto: CreateIncidentDto) {
    const { attachments: attachmentDtos, ...incidentData } = dto;
    const data = {
      ...incidentData,
      incidentDate: dto.incidentDate.toString(),
    };
    const [incident] = await this.database.db.insert(hseIncidents).values(data as any).returning();
    
    if (attachmentDtos && attachmentDtos.length > 0) {
      await this.attachmentsSvc.saveAttachments('hse_incident', incident.id, attachmentDtos);
    }
    
    return incident;
  }

  async findAllIncidents(query: HseQueryDto) {
    const { limit = 20, page = 1, site } = query;
    const whereClause = site ? ilike(hseIncidents.site, `%${site}%`) : undefined;
    
    const [data, totalResult] = await Promise.all([
      this.database.db.query.hseIncidents.findMany({
        where: whereClause,
        limit: Number(limit),
        offset: (Number(page) - 1) * Number(limit),
        orderBy: [desc(hseIncidents.incidentDate)],
      }),
      this.database.db.select({ count: count() }).from(hseIncidents).where(whereClause),
    ]);

    return { data, total: totalResult[0].count, limit: Number(limit), page: Number(page) };
  }

  async createBulkIncidents(dtos: CreateIncidentDto[]) {
    if (!dtos || dtos.length === 0) return { count: 0 };
    const values = dtos.map(dto => ({
      ...dto,
      incidentDate: dto.incidentDate.toString(),
      attachments: undefined
    }));
    let insertedCount = 0;
    for (let i = 0; i < values.length; i += 50) {
      const chunk = values.slice(i, i + 50);
      try {
        const result = await this.database.db.insert(hseIncidents).values(chunk as any).onConflictDoNothing().returning();
        insertedCount += result.length;
      } catch (e) {}
    }
    return { count: insertedCount };
  }

  async updateIncident(id: string, dto: Partial<CreateIncidentDto>) {
    try {
      const { attachments: attachmentDtos, ...incidentData } = dto;
      const data: any = { ...incidentData };
      if (dto.incidentDate) data.incidentDate = dto.incidentDate.toString();
      
      const [updated] = await this.database.db.update(hseIncidents)
        .set(data)
        .where(eq(hseIncidents.id, id))
        .returning();
      
      if (attachmentDtos) {
        await this.attachmentsSvc.saveAttachments('hse_incident', id, attachmentDtos);
      }
      
      return updated;
    } catch (e) {
      throw new NotFoundException(`Incident ${id} not found`);
    }
  }

  async findOneIncident(id: string) {
    const incident = await this.database.db.query.hseIncidents.findFirst({ where: eq(hseIncidents.id, id) });
    if (!incident) throw new NotFoundException(`Incident ${id} not found`);
    const attachments = await this.attachmentsSvc.findByEntity('hse_incident', id);
    return { ...incident, attachments };
  }

  async removeIncident(id: string) {
    try {
      const [deleted] = await this.database.db.delete(hseIncidents).where(eq(hseIncidents.id, id)).returning();
      return deleted;
    } catch (e) {
      throw new NotFoundException(`Incident ${id} not found`);
    }
  }

  // Audits
  async createAudit(dto: CreateAuditDto) {
    const { attachments: attachmentDtos, ...auditData } = dto;
    const data = {
      ...auditData,
      auditDate: dto.auditDate.toString(),
    };
    const [audit] = await this.database.db.insert(hseAudits).values(data as any).returning();
    
    if (attachmentDtos && attachmentDtos.length > 0) {
      await this.attachmentsSvc.saveAttachments('hse_audit', audit.id, attachmentDtos);
    }
    
    return audit;
  }

  async findAllAudits(query: HseQueryDto) {
    const { limit = 20, page = 1, site } = query;
    const whereClause = site ? ilike(hseAudits.site, `%${site}%`) : undefined;
    
    const [data, totalResult] = await Promise.all([
      this.database.db.query.hseAudits.findMany({
        where: whereClause,
        limit: Number(limit),
        offset: (Number(page) - 1) * Number(limit),
        orderBy: [desc(hseAudits.auditDate)],
      }),
      this.database.db.select({ count: count() }).from(hseAudits).where(whereClause),
    ]);

    return { data, total: totalResult[0].count, limit: Number(limit), page: Number(page) };
  }

  async createBulkAudits(dtos: CreateAuditDto[]) {
    if (!dtos || dtos.length === 0) return { count: 0 };
    const values = dtos.map(dto => ({
      ...dto,
      auditDate: dto.auditDate.toString(),
      attachments: undefined
    }));
    let insertedCount = 0;
    for (let i = 0; i < values.length; i += 50) {
      const chunk = values.slice(i, i + 50);
      try {
        const result = await this.database.db.insert(hseAudits).values(chunk as any).onConflictDoNothing().returning();
        insertedCount += result.length;
      } catch (e) {}
    }
    return { count: insertedCount };
  }

  async updateAudit(id: string, dto: Partial<CreateAuditDto>) {
    try {
      const { attachments: attachmentDtos, ...auditData } = dto;
      const data: any = { ...auditData };
      if (dto.auditDate) data.auditDate = dto.auditDate.toString();
      
      const [updated] = await this.database.db.update(hseAudits)
        .set(data)
        .where(eq(hseAudits.id, id))
        .returning();
      
      if (attachmentDtos) {
        await this.attachmentsSvc.saveAttachments('hse_audit', id, attachmentDtos);
      }
      
      return updated;
    } catch (e) {
      throw new NotFoundException(`Audit ${id} not found`);
    }
  }

  async findOneAudit(id: string) {
    const audit = await this.database.db.query.hseAudits.findFirst({ where: eq(hseAudits.id, id) });
    if (!audit) throw new NotFoundException(`Audit ${id} not found`);
    const attachments = await this.attachmentsSvc.findByEntity('hse_audit', id);
    return { ...audit, attachments };
  }

  async removeAudit(id: string) {
    try {
      const [deleted] = await this.database.db.delete(hseAudits).where(eq(hseAudits.id, id)).returning();
      return deleted;
    } catch (e) {
      throw new NotFoundException(`Audit ${id} not found`);
    }
  }

  // Drills
  async createDrill(dto: CreateDrillDto) {
    const { attachments: attachmentDtos, ...drillData } = dto;
    const data = {
      ...drillData,
      drillDate: dto.drillDate.toString(),
    };
    const [drill] = await this.database.db.insert(hseDrills).values(data as any).returning();
    
    if (attachmentDtos && attachmentDtos.length > 0) {
      await this.attachmentsSvc.saveAttachments('hse_drill', drill.id, attachmentDtos);
    }
    
    return drill;
  }

  async findAllDrills(query: HseQueryDto) {
    const { limit = 20, page = 1, site } = query;
    const whereClause = site ? ilike(hseDrills.location, `%${site}%`) : undefined;
    
    const [data, totalResult] = await Promise.all([
      this.database.db.query.hseDrills.findMany({
        where: whereClause,
        limit: Number(limit),
        offset: (Number(page) - 1) * Number(limit),
        orderBy: [desc(hseDrills.drillDate)],
      }),
      this.database.db.select({ count: count() }).from(hseDrills).where(whereClause),
    ]);

    return { data, total: totalResult[0].count, limit: Number(limit), page: Number(page) };
  }

  async createBulkDrills(dtos: CreateDrillDto[]) {
    if (!dtos || dtos.length === 0) return { count: 0 };
    const values = dtos.map(dto => ({
      ...dto,
      drillDate: dto.drillDate.toString(),
      attachments: undefined
    }));
    let insertedCount = 0;
    for (let i = 0; i < values.length; i += 50) {
      const chunk = values.slice(i, i + 50);
      try {
        const result = await this.database.db.insert(hseDrills).values(chunk as any).onConflictDoNothing().returning();
        insertedCount += result.length;
      } catch (e) {}
    }
    return { count: insertedCount };
  }

  async updateDrill(id: string, dto: Partial<CreateDrillDto>) {
    try {
      const { attachments: attachmentDtos, ...drillData } = dto;
      const data: any = { ...drillData };
      if (dto.drillDate) data.drillDate = dto.drillDate.toString();
      
      const [updated] = await this.database.db.update(hseDrills)
        .set(data)
        .where(eq(hseDrills.id, id))
        .returning();
      
      if (attachmentDtos) {
        await this.attachmentsSvc.saveAttachments('hse_drill', id, attachmentDtos);
      }
      
      return updated;
    } catch (e) {
      throw new NotFoundException(`Drill ${id} not found`);
    }
  }

  async findOneDrill(id: string) {
    const drill = await this.database.db.query.hseDrills.findFirst({ where: eq(hseDrills.id, id) });
    if (!drill) throw new NotFoundException(`Drill ${id} not found`);
    const attachments = await this.attachmentsSvc.findByEntity('hse_drill', id);
    return { ...drill, attachments };
  }

  async removeDrill(id: string) {
    try {
      const [deleted] = await this.database.db.delete(hseDrills).where(eq(hseDrills.id, id)).returning();
      return deleted;
    } catch (e) {
      throw new NotFoundException(`Drill ${id} not found`);
    }
  }

  async getStats() {
    const [severityData, statusData, auditResult] = await Promise.all([
      this.database.db.select({ severity: hseIncidents.severity, count: count() }).from(hseIncidents).groupBy(hseIncidents.severity),
      this.database.db.select({ status: hseIncidents.status, count: count() }).from(hseIncidents).groupBy(hseIncidents.status),
      this.database.db.select({ average: avg(hseAudits.score) }).from(hseAudits),
    ]);

    const severityCount: any = { low: 0, medium: 0, high: 0, critical: 0 };
    severityData.forEach(d => {
      if (d.severity in severityCount) severityCount[d.severity] = d.count;
    });

    const statusCount: any = { open: 0, investigating: 0, closed: 0 };
    statusData.forEach(d => {
      if (d.status in statusCount) statusCount[d.status] = d.count;
    });

    return { 
      severityCount, 
      statusCount, 
      avgAuditScore: Number(auditResult[0].average || 100)
    };
  }
}
