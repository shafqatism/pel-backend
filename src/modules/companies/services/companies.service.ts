import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';
import { companies } from '../../../database/schema';
import { eq, or, ilike, and, desc, count } from 'drizzle-orm';
import { CreateCompanyDto, UpdateCompanyDto } from '../dto/company.dto';
import { AttachmentsService } from '../../attachments/attachments.service';

@Injectable()
export class CompaniesService {
  constructor(
    private readonly database: DatabaseService,
    private readonly attachmentsSvc: AttachmentsService,
  ) {}

  async create(dto: CreateCompanyDto) {
    const { attachments: attachmentDtos, ...companyData } = dto;
    const [company] = await this.database.db.insert(companies).values(companyData as any).returning();
    
    if (attachmentDtos && attachmentDtos.length > 0) {
      await this.attachmentsSvc.saveAttachments('company', company.id, attachmentDtos);
    }
    
    return company;
  }

  async createBulk(dtos: CreateCompanyDto[]) {
    if (!dtos || dtos.length === 0) return { count: 0 };
    const values = dtos.map(dto => ({
      ...dto,
      attachments: undefined
    }));
    
    let insertedCount = 0;
    for (let i = 0; i < values.length; i += 50) {
      const chunk = values.slice(i, i + 50);
      try {
        const result = await this.database.db.insert(companies).values(chunk as any).onConflictDoNothing({ target: companies.name }).returning();
        insertedCount += result.length;
      } catch (e) {
      }
    }
    return { count: insertedCount };
  }

  async findAll(query: any = {}) {
    const { page = 1, limit = 20, search, category, status } = query;
    const whereConditions = [];

    if (search) {
      whereConditions.push(
        or(
          ilike(companies.name, `%${search}%`),
          ilike(companies.email, `%${search}%`),
          ilike(companies.contactPerson, `%${search}%`)
        )
      );
    }

    if (category) whereConditions.push(eq(companies.category, category));
    if (status) whereConditions.push(eq(companies.status, status));

    const whereClause = whereConditions.length > 0 ? and(...whereConditions) : undefined;

    const [data, totalResult] = await Promise.all([
      this.database.db.query.companies.findMany({
        where: whereClause,
        offset: (Number(page) - 1) * Number(limit),
        limit: Number(limit),
        orderBy: [desc(companies.createdAt)],
      }),
      this.database.db.select({ count: count() }).from(companies).where(whereClause),
    ]);

    return {
      data,
      total: totalResult[0].count,
      page: Number(page),
      limit: Number(limit),
    };
  }

  async findOne(id: string) {
    const company = await this.database.db.query.companies.findFirst({
      where: eq(companies.id, id),
    });
    if (!company) throw new NotFoundException('Company not found');
    
    const attachments = await this.attachmentsSvc.findByEntity('company', id);
    return { ...company, attachments };
  }

  async update(id: string, dto: UpdateCompanyDto) {
    await this.findOne(id);
    const { attachments: attachmentDtos, ...companyData } = dto;
    const [updated] = await this.database.db.update(companies)
      .set(companyData as any)
      .where(eq(companies.id, id))
      .returning();
    
    if (attachmentDtos) {
      await this.attachmentsSvc.saveAttachments('company', id, attachmentDtos);
    }
    
    return updated;
  }

  async remove(id: string) {
    await this.findOne(id);
    const [deleted] = await this.database.db.delete(companies)
      .where(eq(companies.id, id))
      .returning();
    return deleted;
  }
}
