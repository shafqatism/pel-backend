import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';
import { employees, attendance } from '../../../database/schema';
import { desc, eq, and } from 'drizzle-orm';
import { FastifyReply } from 'fastify';
import { ExportUtils } from '../../../common/utils/export.utils';

@Injectable()
export class HrReportsService {
  constructor(private readonly database: DatabaseService) {}

  async exportData(type: string, format: 'csv' | 'excel' | 'pdf', reply: FastifyReply) {
    let data: any[] = [];
    let cols: any[] = [];
    let title = 'HR Report';

    switch (type) {
      case 'employees':
        const empData = await this.database.db.query.employees.findMany({
          orderBy: [desc(employees.createdAt)],
        });
        data = empData.map((e) => ({
          fullName: e.fullName,
          designation: e.designation,
          department: e.department,
          cnic: e.cnic ?? '',
          phone: e.phone ?? '',
          email: e.email ?? '',
          status: e.status,
          joiningDate: e.joiningDate ?? '',
          clientEmpCode: e.clientEmpCode ?? '',
          peopleEmpCode: e.peopleEmpCode ?? '',
          basicSalary: e.basicSalary,
        }));
        title = 'Employee Directory';
        cols = [
          { header: 'Full Name', key: 'fullName', width: 25 },
          { header: 'Designation', key: 'designation', width: 20 },
          { header: 'Department', key: 'department', width: 20 },
          { header: 'CNIC', key: 'cnic', width: 18 },
          { header: 'Phone', key: 'phone', width: 15 },
          { header: 'Email', key: 'email', width: 25 },
          { header: 'Status', key: 'status', width: 12 },
          { header: 'Joining Date', key: 'joiningDate', width: 15 },
          { header: 'Client Code', key: 'clientEmpCode', width: 15 },
          { header: 'People Code', key: 'peopleEmpCode', width: 15 },
          { header: 'Salary', key: 'basicSalary', width: 15 },
        ];
        break;

      case 'attendance':
        const attData = await this.database.db.query.attendance.findMany({
          with: { employee: true },
          orderBy: [desc(attendance.date)],
        });
        data = attData.map((a) => ({
          date: a.date,
          employeeName: a.employee?.fullName ?? 'Unknown',
          site: a.site ?? '',
          checkIn: a.checkIn ? new Date(a.checkIn).toLocaleTimeString() : '',
          checkOut: a.checkOut ? new Date(a.checkOut).toLocaleTimeString() : '',
          status: a.status,
          notes: a.notes ?? '',
        }));
        title = 'Attendance Logs';
        cols = [
          { header: 'Date', key: 'date', width: 15 },
          { header: 'Employee', key: 'employeeName', width: 25 },
          { header: 'Site', key: 'site', width: 20 },
          { header: 'Check In', key: 'checkIn', width: 15 },
          { header: 'Check Out', key: 'checkOut', width: 15 },
          { header: 'Status', key: 'status', width: 12 },
          { header: 'Notes', key: 'notes', width: 30 },
        ];
        break;

      default:
        reply.status(400).send({ message: `Unknown export type: ${type}` });
        return;
    }

    const filename = `PEL_HR_${type}_${new Date().toISOString().slice(0, 10)}`;

    if (format === 'excel') {
      return ExportUtils.toExcel(reply, filename, data, cols);
    } else if (format === 'pdf') {
      return ExportUtils.toPdf(reply, filename, title, data, cols);
    } else {
      return ExportUtils.toCsv(reply, filename, data);
    }
  }
}
