import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';
import { employees } from '../../../database/schema';
import { eq, or, ilike, and, desc, asc, count, sum } from 'drizzle-orm';
import { CreateEmployeeDto, UpdateEmployeeDto, EmployeeQueryDto } from '../dto';
import { PaginatedResponseDto } from '../../../common/dto';
import { AttachmentsService } from '../../attachments/attachments.service';

@Injectable()
export class EmployeesService {
  constructor(
    private readonly database: DatabaseService,
    private readonly attachmentsSvc: AttachmentsService,
  ) {}

  async create(dto: CreateEmployeeDto) {
    if (dto.cnic) {
      const existing = await this.database.db.query.employees.findFirst({
        where: eq(employees.cnic, dto.cnic),
      });
      if (existing) throw new ConflictException(`Employee with CNIC "${dto.cnic}" already exists`);
    }
    const { attachments: attachmentDtos, ...employeeData } = dto;
    const data = {
      ...employeeData,
      birthDate: dto.birthDate ? dto.birthDate.toString() : null,
      joiningDate: dto.joiningDate ? dto.joiningDate.toString() : null,
      basicSalary: dto.basicSalary ? dto.basicSalary.toString() : '0',
    };
    const [emp] = await this.database.db.insert(employees).values(data as any).returning();
    
    if (attachmentDtos && attachmentDtos.length > 0) {
      await this.attachmentsSvc.saveAttachments('employee', emp.id, attachmentDtos);
    }

    return {
      ...emp,
      basicSalary: Number(emp.basicSalary),
    };
  }

  async createBulk(dtos: CreateEmployeeDto[]) {
    if (!dtos || dtos.length === 0) return { count: 0 };
    const values = dtos.map(dto => ({
      ...dto,
      birthDate: dto.birthDate ? dto.birthDate.toString() : null,
      joiningDate: dto.joiningDate ? dto.joiningDate.toString() : null,
      basicSalary: dto.basicSalary ? dto.basicSalary.toString() : '0',
    }));
    
    // Process in chunks of 50 to prevent large unhandled insert failures
    let insertedCount = 0;
    for (let i = 0; i < values.length; i += 50) {
      const chunk = values.slice(i, i + 50);
      try {
        const result = await this.database.db.insert(employees).values(chunk as any).onConflictDoNothing({ target: employees.cnic }).returning();
        insertedCount += result.length;
      } catch (e) {
        // If there's an error on a specific chunk, just continue for resilience
      }
    }
    return { count: insertedCount };
  }

  async findAll(query: EmployeeQueryDto) {
    const { page = 1, limit = 20, search, sortBy = 'createdAt', sortOrder = 'desc', department, status } = query;
    
    const whereConditions = [];
    if (search) {
      whereConditions.push(
        or(
          ilike(employees.fullName, `%${search}%`),
          ilike(employees.cnic, `%${search}%`),
          ilike(employees.phone, `%${search}%`),
          ilike(employees.designation, `%${search}%`),
          ilike(employees.clientEmpCode, `%${search}%`),
          ilike(employees.peopleEmpCode, `%${search}%`)
        )
      );
    }
    if (department) whereConditions.push(eq(employees.department, department));
    if (status) whereConditions.push(eq(employees.status, status));

    const whereClause = whereConditions.length > 0 ? and(...whereConditions) : undefined;
    const colName = (employees as any)[sortBy] ? sortBy : 'createdAt';
    const orderBy = sortOrder.toLowerCase() === 'asc' ? asc((employees as any)[colName]) : desc((employees as any)[colName]);

    const [data, totalResult] = await Promise.all([
      this.database.db.query.employees.findMany({
        where: whereClause,
        limit: Number(limit),
        offset: (Number(page) - 1) * Number(limit),
        orderBy: [orderBy],
      }),
      this.database.db.select({ count: count() }).from(employees).where(whereClause),
    ]);

    const convertedData = data.map(emp => ({
      ...emp,
      basicSalary: Number(emp.basicSalary),
    }));

    return new PaginatedResponseDto(convertedData as any, totalResult[0].count, Number(page), Number(limit));
  }

  async findOne(id: string) {
    const e = await this.database.db.query.employees.findFirst({ 
      where: eq(employees.id, id), 
      with: { attendanceRecords: true } 
    });
    if (!e) throw new NotFoundException(`Employee "${id}" not found`);
    
    const attachments = await this.attachmentsSvc.findByEntity('employee', id);
    
    return {
      ...e,
      basicSalary: Number(e.basicSalary),
      attachments,
    };
  }

  async getStats() {
    const [totalResult, depts, statuses, salaryResult] = await Promise.all([
      this.database.db.select({ count: count() }).from(employees),
      this.database.db.select({ department: employees.department, count: count() }).from(employees).groupBy(employees.department),
      this.database.db.select({ status: employees.status, count: count() }).from(employees).groupBy(employees.status),
      this.database.db.select({ total: sum(employees.basicSalary) }).from(employees),
    ]);

    const byDepartment: Record<string, number> = {};
    depts.forEach(d => byDepartment[d.department] = d.count);

    const byStatus: Record<string, number> = {};
    statuses.forEach(s => byStatus[s.status] = s.count);

    return { 
      totalEmployees: totalResult[0].count, 
      byDepartment, 
      byStatus, 
      totalSalary: Number(salaryResult[0].total || 0) 
    };
  }

  async update(id: string, dto: UpdateEmployeeDto) {
    await this.findOne(id);
    const { attachments: attachmentDtos, ...employeeData } = dto;
    const data: any = { ...employeeData };
    if (dto.joiningDate) data.joiningDate = dto.joiningDate.toString();
    if (dto.birthDate) data.birthDate = dto.birthDate.toString();
    if (dto.basicSalary !== undefined) data.basicSalary = dto.basicSalary.toString();
    
    const [emp] = await this.database.db.update(employees)
      .set(data)
      .where(eq(employees.id, id))
      .returning();
    
    if (attachmentDtos) {
      await this.attachmentsSvc.saveAttachments('employee', id, attachmentDtos);
    }
    
    return {
      ...emp,
      basicSalary: Number(emp.basicSalary),
    };
  }

  async remove(id: string) {
    const emp = await this.findOne(id);
    await this.database.db.delete(employees).where(eq(employees.id, id));
    return { message: `Employee "${emp.fullName}" deleted` };
  }

  async getDropdownList() {
    return this.database.db.select({
      id: employees.id,
      fullName: employees.fullName,
      designation: employees.designation,
    }).from(employees).where(eq(employees.status, 'active')).orderBy(asc(employees.fullName));
  }
}
