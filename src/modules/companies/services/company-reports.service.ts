import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';
import { companies } from '../../../database/schema';
import { desc } from 'drizzle-orm';
import { FastifyReply } from 'fastify';
import { ExportUtils } from '../../../common/utils/export.utils';

@Injectable()
export class CompanyReportsService {
  constructor(private readonly database: DatabaseService) {}

  async exportData(format: 'csv' | 'excel' | 'pdf', reply: FastifyReply) {
    const dataRaw = await this.database.db.query.companies.findMany({
      orderBy: [desc(companies.createdAt)],
    });

    const data = dataRaw.map((c) => ({
      name: c.name,
      email: c.email,
      phone: c.phone ?? '',
      contactPerson: c.contactPerson ?? '',
      category: c.category,
      status: c.status,
      industry: c.industry ?? '',
      website: c.website ?? '',
    }));

    const title = 'Registered Companies Directory';
    const cols = [
      { header: 'Company Name', key: 'name', width: 30 },
      { header: 'Email', key: 'email', width: 25 },
      { header: 'Phone', key: 'phone', width: 20 },
      { header: 'Contact Person', key: 'contactPerson', width: 25 },
      { header: 'Category', key: 'category', width: 15 },
      { header: 'Status', key: 'status', width: 12 },
      { header: 'Industry', key: 'industry', width: 20 },
      { header: 'Website', key: 'website', width: 30 },
    ];

    const filename = `PEL_Companies_${new Date().toISOString().slice(0, 10)}`;

    if (format === 'excel') {
      return ExportUtils.toExcel(reply, filename, data, cols);
    } else if (format === 'pdf') {
      return ExportUtils.toPdf(reply, filename, title, data, cols);
    } else {
      return ExportUtils.toCsv(reply, filename, data);
    }
  }
}
