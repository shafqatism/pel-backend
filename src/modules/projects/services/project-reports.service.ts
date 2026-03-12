import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';
import { projects, projectSites } from '../../../database/schema';
import { desc, eq } from 'drizzle-orm';
import { FastifyReply } from 'fastify';
import { ExportUtils } from '../../../common/utils/export.utils';

@Injectable()
export class ProjectReportsService {
  constructor(private readonly database: DatabaseService) {}

  async exportData(type: string, format: 'csv' | 'excel' | 'pdf', reply: FastifyReply) {
    let data: any[] = [];
    let cols: any[] = [];
    let title = 'Project Management Report';

    switch (type) {
      case 'projects':
        const projData = await this.database.db.query.projects.findMany({
          orderBy: [desc(projects.createdAt)],
          with: { company: true }
        });
        data = projData.map((p) => ({
          name: p.name,
          startDate: p.startDate ?? '',
          endDate: p.endDate ?? '',
          status: p.status,
          company: p.company?.name ?? '',
          description: p.description ?? '',
        }));
        title = 'Projects/Blocks Directory';
        cols = [
          { header: 'Project Name', key: 'name', width: 25 },
          { header: 'Start Date', key: 'startDate', width: 15 },
          { header: 'End Date', key: 'endDate', width: 15 },
          { header: 'Status', key: 'status', width: 12 },
          { header: 'Operator Company', key: 'company', width: 25 },
          { header: 'Description', key: 'description', width: 40 },
        ];
        break;

      case 'sites':
        const siteData = await this.database.db.query.projectSites.findMany({
          orderBy: [desc(projectSites.siteName)],
          with: { project: true }
        });
        data = siteData.map((s) => ({
          siteName: s.siteName,
          project: s.project?.name ?? '',
          phase: s.phase,
          status: s.status,
          location: s.location ?? '',
          district: s.district ?? '',
          province: s.province ?? '',
          siteInCharge: s.siteInCharge ?? '',
          startDate: s.startDate ?? '',
        }));
        title = 'Project Sites Directory';
        cols = [
          { header: 'Site Name', key: 'siteName', width: 25 },
          { header: 'Associated Project', key: 'project', width: 25 },
          { header: 'Phase', key: 'phase', width: 15 },
          { header: 'Status', key: 'status', width: 12 },
          { header: 'Location', key: 'location', width: 20 },
          { header: 'District', key: 'district', width: 15 },
          { header: 'Province', key: 'province', width: 15 },
          { header: 'Site In Charge', key: 'siteInCharge', width: 20 },
          { header: 'Start Date', key: 'startDate', width: 15 },
        ];
        break;

      default:
        reply.status(400).send({ message: `Unknown export type: ${type}` });
        return;
    }

    const filename = `PEL_Projects_${type}_${new Date().toISOString().slice(0, 10)}`;

    if (format === 'excel') {
      return ExportUtils.toExcel(reply, filename, data, cols);
    } else if (format === 'pdf') {
      return ExportUtils.toPdf(reply, filename, title, data, cols);
    } else {
      return ExportUtils.toCsv(reply, filename, data);
    }
  }
}
