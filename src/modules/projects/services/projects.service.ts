import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';
import { projects } from '../../../database/schema';
import { eq, or, ilike, and, desc, asc, count } from 'drizzle-orm';
import { CreateProjectDto, UpdateProjectDto, ProjectQueryDto } from '../dto';
import { PaginatedResponseDto } from '../../../common/dto';
import { AttachmentsService } from '../../attachments/attachments.service';

@Injectable()
export class ProjectsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly attachmentsSvc: AttachmentsService,
  ) {}

  async create(dto: CreateProjectDto) {
    const { attachments: attachmentDtos, ...projectData } = dto;
    
    const [project] = await this.database.db.insert(projects).values(projectData as any).returning();
    
    if (attachmentDtos && attachmentDtos.length > 0) {
      await this.attachmentsSvc.saveAttachments('project', project.id, attachmentDtos);
    }
    
    return project;
  }

  async createBulk(dtos: CreateProjectDto[]) {
    if (!dtos || dtos.length === 0) return { count: 0 };
    const values = dtos.map(dto => ({
      ...dto,
      startDate: dto.startDate ? new Date(dto.startDate).toISOString() : null,
      endDate: dto.endDate ? new Date(dto.endDate).toISOString() : null,
      attachments: undefined
    }));
    
    let insertedCount = 0;
    for (let i = 0; i < values.length; i += 50) {
      const chunk = values.slice(i, i + 50);
      try {
        const result = await this.database.db.insert(projects).values(chunk as any).onConflictDoNothing({ target: projects.name }).returning();
        insertedCount += result.length;
      } catch (e) {
      }
    }
    return { count: insertedCount };
  }

  async findAll(query: ProjectQueryDto) {
    const { page = 1, limit = 20, search, sortBy = 'createdAt', sortOrder = 'desc', status } = query;
    const whereConditions = [];

    if (search) {
      whereConditions.push(ilike(projects.name, `%${search}%`));
    }
    if (status) whereConditions.push(eq(projects.status, status));

    const whereClause = whereConditions.length > 0 ? and(...whereConditions) : undefined;
    const colName = (projects as any)[sortBy] ? sortBy : 'createdAt';
    const orderBy = sortOrder.toLowerCase() === 'asc' ? asc((projects as any)[colName]) : desc((projects as any)[colName]);

    const [data, totalResult] = await Promise.all([
      this.database.db.query.projects.findMany({
        where: whereClause,
        with: { company: true },
        limit: Number(limit),
        offset: (Number(page) - 1) * Number(limit),
        orderBy: [orderBy],
      }),
      this.database.db.select({ count: count() }).from(projects).where(whereClause),
    ]);

    return new PaginatedResponseDto(data as any, totalResult[0].count, Number(page), Number(limit));
  }

  async findOne(id: string) {
    const project = await this.database.db.query.projects.findFirst({ where: eq(projects.id, id) });
    if (!project) throw new NotFoundException(`Project "${id}" not found`);
    
    const attachments = await this.attachmentsSvc.findByEntity('project', id);
    return { ...project, attachments };
  }

  async update(id: string, dto: UpdateProjectDto) {
    await this.findOne(id);
    const { attachments: attachmentDtos, ...projectData } = dto;
    
    const [updated] = await this.database.db.update(projects)
      .set(projectData as any)
      .where(eq(projects.id, id))
      .returning();
    
    if (attachmentDtos) {
      await this.attachmentsSvc.saveAttachments('project', id, attachmentDtos);
    }
    
    return updated;
  }

  async remove(id: string) {
    await this.findOne(id);
    const [deleted] = await this.database.db.delete(projects).where(eq(projects.id, id)).returning();
    return deleted;
  }
}
