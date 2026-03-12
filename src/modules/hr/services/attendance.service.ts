import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';
import { attendance, employees } from '../../../database/schema';
import { eq, or, ilike, and, desc, asc, count, gte, lte } from 'drizzle-orm';
import { CreateAttendanceDto, AttendanceQueryDto } from '../dto';
import { PaginatedResponseDto } from '../../../common/dto';
import { AttachmentsService } from '../../attachments/attachments.service';

@Injectable()
export class AttendanceService {
  constructor(
    private readonly database: DatabaseService,
    private readonly attachmentsSvc: AttachmentsService,
  ) {}

  async create(dto: CreateAttendanceDto) {
    const { attachments: attachmentDtos, ...attendanceData } = dto;
    const data = {
      ...attendanceData,
      date: dto.date.toString(),
      checkIn: dto.checkIn ? new Date(dto.checkIn) : null,
      checkOut: dto.checkOut ? new Date(dto.checkOut) : null,
      overtimeIn: dto.overtimeIn ? new Date(dto.overtimeIn) : null,
      overtimeOut: dto.overtimeOut ? new Date(dto.overtimeOut) : null,
    };
    const [record] = await this.database.db.insert(attendance).values(data as any).returning();
    
    if (attachmentDtos && attachmentDtos.length > 0) {
      await this.attachmentsSvc.saveAttachments('attendance', record.id, attachmentDtos);
    }
    
    return record;
  }

  async findAll(query: AttendanceQueryDto) {
    const { page = 1, limit = 20, search, sortOrder = 'desc', employeeId, date, startDate, endDate } = query;
    const whereConditions = [];
    
    if (employeeId) whereConditions.push(eq(attendance.employeeId, employeeId));
    if (date) {
      whereConditions.push(eq(attendance.date, date.toString()));
    }
    if (startDate) {
      whereConditions.push(gte(attendance.date, startDate.toString()));
    }
    if (endDate) {
      whereConditions.push(lte(attendance.date, endDate.toString()));
    }
    
    const orderBy = sortOrder.toLowerCase() === 'asc' 
      ? [asc(attendance.date), asc(attendance.createdAt)] 
      : [desc(attendance.date), desc(attendance.createdAt)];

    if (search) {
       const [data, totalResult] = await Promise.all([
          this.database.db.select({
            attendance: attendance,
            employee: employees,
          })
          .from(attendance)
          .innerJoin(employees, eq(attendance.employeeId, employees.id))
          .where(and(...whereConditions, ilike(employees.fullName, `%${search}%`)))
          .limit(Number(limit))
          .offset((Number(page) - 1) * Number(limit))
          .orderBy(...orderBy),
          this.database.db.select({ count: count() })
          .from(attendance)
          .innerJoin(employees, eq(attendance.employeeId, employees.id))
          .where(and(...whereConditions, ilike(employees.fullName, `%${search}%`))),
       ]);
       
       const transformed = data.map(d => ({ ...d.attendance, employee: d.employee }));
       return new PaginatedResponseDto(transformed as any, totalResult[0].count, Number(page), Number(limit));
    } else {
       const whereClause = whereConditions.length > 0 ? and(...whereConditions) : undefined;
       const [data, totalResult] = await Promise.all([
          this.database.db.query.attendance.findMany({
            where: whereClause,
            limit: Number(limit),
            offset: (Number(page) - 1) * Number(limit),
            with: { employee: true },
            orderBy: orderBy,
          }),
          this.database.db.select({ count: count() }).from(attendance).where(whereClause),
       ]);
       return new PaginatedResponseDto(data as any, totalResult[0].count, Number(page), Number(limit));
    }
  }

  async update(id: string, dto: Partial<CreateAttendanceDto>) {
    try {
      const { attachments: attachmentDtos, ...attendanceData } = dto;
      const data: any = { ...attendanceData };
      if (dto.checkIn) data.checkIn = new Date(dto.checkIn);
      if (dto.checkOut) data.checkOut = new Date(dto.checkOut);
      if (dto.overtimeIn) data.overtimeIn = new Date(dto.overtimeIn);
      if (dto.overtimeOut) data.overtimeOut = new Date(dto.overtimeOut);
      
      const [updated] = await this.database.db.update(attendance)
        .set(data)
        .where(eq(attendance.id, id))
        .returning();
      
      if (attachmentDtos) {
        await this.attachmentsSvc.saveAttachments('attendance', id, attachmentDtos);
      }
      
      return updated;
    } catch (e) {
      throw new NotFoundException(`Attendance ${id} not found`);
    }
  }

  async findOne(id: string) {
    const record = await this.database.db.query.attendance.findFirst({
      where: eq(attendance.id, id),
      with: { employee: true }
    });
    if (!record) throw new NotFoundException(`Attendance ${id} not found`);
    
    const attachments = await this.attachmentsSvc.findByEntity('attendance', id);
    return { ...record, attachments };
  }

  async remove(id: string) {
    try {
      await this.database.db.delete(attendance).where(eq(attendance.id, id));
      return { message: 'Attendance deleted' };
    } catch (e) {
      throw new NotFoundException(`Attendance ${id} not found`);
    }
  }

  async getStats() {
    const today = new Date().toISOString().split('T')[0];
    
    const stats = await this.database.db.select({
      status: attendance.status,
      count: count(),
    })
    .from(attendance)
    .where(eq(attendance.date, today))
    .groupBy(attendance.status);

    const counts: any = { present: 0, absent: 0, late: 0, leave: 0 };
    stats.forEach(s => {
      if (s.status in counts) counts[s.status] = s.count;
    });

    return { 
      ...counts, 
      onLeave: counts.leave, 
      date: today 
    };
  }

  async getHeadcount(site: string, date: string) {
    const result = await this.database.db.select({
      count: count(),
    })
    .from(attendance)
    .where(and(
      eq(attendance.site, site),
      eq(attendance.date, date),
      eq(attendance.status, 'present')
    ));
    
    return { count: result[0].count };
  }
}
