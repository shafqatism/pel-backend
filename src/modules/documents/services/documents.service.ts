import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';
import { documents } from '../../../database/schema';
import { eq, or, ilike, and, desc, asc, count } from 'drizzle-orm';
import { CreateDocumentDto, UpdateDocumentDto, DocumentQueryDto } from '../dto';
import { PaginatedResponseDto } from '../../../common/dto';
import { AttachmentsService } from '../../attachments/attachments.service';

@Injectable()
export class DocumentsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly attachmentsSvc: AttachmentsService,
  ) {}

  async create(dto: CreateDocumentDto) {
    const { attachments: attachmentDtos, ...docData } = dto;
    const data = {
      ...docData,
      fileSize: dto.fileSize ? Number(dto.fileSize) : null,
    };
    const [doc] = await this.database.db.insert(documents).values(data as any).returning();

    if (attachmentDtos && attachmentDtos.length > 0) {
      await this.attachmentsSvc.saveAttachments('document', doc.id, attachmentDtos);
    }

    return doc;
  }

  async findAll(query: DocumentQueryDto) {
    const { page = 1, limit = 20, search, sortBy = 'createdAt', sortOrder = 'desc', category, department, site } = query;
    const whereConditions = [];

    if (search) {
      whereConditions.push(
        or(
          ilike(documents.title, `%${search}%`),
          ilike(documents.description, `%${search}%`)
        )
      );
    }
    if (category) whereConditions.push(eq(documents.category, category));
    if (department) whereConditions.push(eq(documents.department, department));
    if (site) whereConditions.push(ilike(documents.site, `%${site}%`));

    const whereClause = whereConditions.length > 0 ? and(...whereConditions) : undefined;
    const colName = (documents as any)[sortBy] ? sortBy : 'createdAt';
    const orderBy = sortOrder.toLowerCase() === 'asc' ? asc((documents as any)[colName]) : desc((documents as any)[colName]);

    const [data, totalResult] = await Promise.all([
      this.database.db.query.documents.findMany({
        where: whereClause,
        limit: Number(limit),
        offset: (Number(page) - 1) * Number(limit),
        orderBy: [orderBy],
      }),
      this.database.db.select({ count: count() }).from(documents).where(whereClause),
    ]);

    return new PaginatedResponseDto(data as any, totalResult[0].count, Number(page), Number(limit));
  }

  async findOne(id: string) {
    const d = await this.database.db.query.documents.findFirst({ where: eq(documents.id, id) });
    if (!d) throw new NotFoundException(`Document "${id}" not found`);

    const attachments = await this.attachmentsSvc.findByEntity('document', id);
    return { ...d, attachments };
  }

  async update(id: string, dto: UpdateDocumentDto) {
    await this.findOne(id);
    const { attachments: attachmentDtos, ...docData } = dto;
    const data: any = { ...docData };
    if (dto.fileSize !== undefined) data.fileSize = dto.fileSize ? Number(dto.fileSize) : null;
    
    const [updated] = await this.database.db.update(documents)
      .set(data)
      .where(eq(documents.id, id))
      .returning();
    
    if (attachmentDtos) {
      await this.attachmentsSvc.saveAttachments('document', id, attachmentDtos);
    }

    return updated;
  }

  async remove(id: string) {
    await this.findOne(id);
    const [deleted] = await this.database.db.delete(documents).where(eq(documents.id, id)).returning();
    return deleted;
  }
}
