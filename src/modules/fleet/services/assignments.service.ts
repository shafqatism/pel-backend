import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';
import { vehicleAssignments } from '../../../database/schema';
import { eq, or, ilike, and, desc, asc, count } from 'drizzle-orm';
import { CreateAssignmentDto, UpdateAssignmentDto } from '../dto';
import { PaginatedResponseDto, PaginationQueryDto } from '../../../common/dto';
import { AttachmentsService } from '../../attachments/attachments.service';

@Injectable()
export class AssignmentsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly attachmentsSvc: AttachmentsService,
  ) {}

  async create(dto: CreateAssignmentDto) {
    const { attachments: attachmentDtos, ...assignmentData } = dto;
    const data = {
      ...assignmentData,
      assignmentDate: dto.assignmentDate.toString(),
      returnDate: dto.returnDate ? dto.returnDate.toString() : null,
    };
    const [assignment] = await this.database.db.insert(vehicleAssignments).values(data as any).returning();

    if (attachmentDtos && attachmentDtos.length > 0) {
      await this.attachmentsSvc.saveAttachments('vehicle_assignment', assignment.id, attachmentDtos);
    }

    return assignment;
  }

  async findAll(query: PaginationQueryDto) {
    const { page = 1, limit = 20, search, sortOrder = 'desc' } = query;
    const whereConditions = [];

    if (search) {
      whereConditions.push(
        or(
          ilike(vehicleAssignments.assignedTo, `%${search}%`),
          ilike(vehicleAssignments.assignedBy, `%${search}%`),
          ilike(vehicleAssignments.purpose, `%${search}%`)
        )
      );
    }

    const whereClause = whereConditions.length > 0 ? and(...whereConditions) : undefined;
    const orderBy = sortOrder.toLowerCase() === 'asc' ? asc(vehicleAssignments.createdAt) : desc(vehicleAssignments.createdAt);

    const [data, totalResult] = await Promise.all([
      this.database.db.query.vehicleAssignments.findMany({
        where: whereClause,
        limit: Number(limit),
        offset: (Number(page) - 1) * Number(limit),
        with: { vehicle: true },
        orderBy: [orderBy],
      }),
      this.database.db.select({ count: count() }).from(vehicleAssignments).where(whereClause),
    ]);

    return new PaginatedResponseDto(data as any, totalResult[0].count, Number(page), Number(limit));
  }

  async findOne(id: string) {
    const assignment = await this.database.db.query.vehicleAssignments.findFirst({
      where: eq(vehicleAssignments.id, id),
      with: { vehicle: true },
    });
    if (!assignment) throw new NotFoundException(`Assignment "${id}" not found`);

    const attachments = await this.attachmentsSvc.findByEntity('vehicle_assignment', id);
    return { ...assignment, attachments };
  }

  async update(id: string, dto: UpdateAssignmentDto) {
    try {
      const { attachments: attachmentDtos, ...assignmentData } = dto;
      const data: any = { ...assignmentData };
      
      // Clean up empty strings to null for optional fields
      const optionalFields = ['purpose', 'assignedTo', 'assignedBy'];
      optionalFields.forEach(field => {
        if (data[field] === '') data[field] = null;
      });

      if (dto.assignmentDate) data.assignmentDate = dto.assignmentDate.toString();
      if (dto.returnDate) data.returnDate = dto.returnDate.toString();
      
      const [updated] = await this.database.db.update(vehicleAssignments)
        .set(data)
        .where(eq(vehicleAssignments.id, id))
        .returning();
      
      if (attachmentDtos) {
        await this.attachmentsSvc.saveAttachments('vehicle_assignment', id, attachmentDtos);
      }
        
      return updated;
    } catch (e) {
      throw new NotFoundException(`Assignment "${id}" not found`);
    }
  }

  async remove(id: string) {
    try {
      await this.database.db.delete(vehicleAssignments).where(eq(vehicleAssignments.id, id));
      return { message: 'Assignment deleted' };
    } catch (e) {
      throw new NotFoundException(`Assignment "${id}" not found`);
    }
  }

  async createBulk(dtos: CreateAssignmentDto[]) {
    if (!dtos || dtos.length === 0) return { count: 0 };
    const values = dtos.map(dto => ({
      ...dto,
      assignmentDate: dto.assignmentDate ? dto.assignmentDate.toString() : new Date().toISOString().split('T')[0],
      returnDate: dto.returnDate ? dto.returnDate.toString() : null,
      attachments: undefined
    }));
    
    let insertedCount = 0;
    for (let i = 0; i < values.length; i += 50) {
      const chunk = values.slice(i, i + 50);
      try {
        const result = await this.database.db.insert(vehicleAssignments).values(chunk as any).returning();
        insertedCount += result.length;
      } catch (e) {
      }
    }
    return { count: insertedCount };
  }
}
