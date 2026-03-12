import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';
import { hseIncidents, hseAudits, hseDrills } from '../../../database/schema';
import { desc } from 'drizzle-orm';
import { FastifyReply } from 'fastify';
import { ExportUtils } from '../../../common/utils/export.utils';

@Injectable()
export class HseReportsService {
  constructor(private readonly database: DatabaseService) {}

  async exportData(type: 'incidents' | 'audits' | 'drills', format: 'csv' | 'excel' | 'pdf', reply: FastifyReply) {
    let data: any[] = [];
    let title = '';
    let cols: any[] = [];
    let filename = '';

    if (type === 'incidents') {
      const records = await this.database.db.query.hseIncidents.findMany({
        orderBy: [desc(hseIncidents.incidentDate)],
      });
      data = records.map(r => ({
        title: r.title,
        date: r.incidentDate,
        severity: r.severity,
        location: r.location,
        reportedBy: r.reportedBy,
        status: r.status,
      }));
      title = 'Safety Incidents Log';
      cols = [
        { header: 'Title', key: 'title', width: 30 },
        { header: 'Date', key: 'date', width: 15 },
        { header: 'Severity', key: 'severity', width: 12 },
        { header: 'Location', key: 'location', width: 25 },
        { header: 'Reported By', key: 'reportedBy', width: 25 },
        { header: 'Status', key: 'status', width: 12 },
      ];
      filename = `HSE_Incidents_${new Date().toISOString().slice(0, 10)}`;
    } else if (type === 'audits') {
      const records = await this.database.db.query.hseAudits.findMany({
        orderBy: [desc(hseAudits.auditDate)],
      });
      data = records.map(r => ({
        title: r.auditTitle,
        date: r.auditDate,
        auditor: r.auditorName,
        findings: r.findings,
        score: r.score.toString(),
        site: r.site ?? '',
      }));
      title = 'Safety Audits Directory';
      cols = [
        { header: 'Audit Title', key: 'title', width: 30 },
        { header: 'Date', key: 'date', width: 15 },
        { header: 'Auditor', key: 'auditor', width: 25 },
        { header: 'Findings', key: 'findings', width: 20 },
        { header: 'Score (%)', key: 'score', width: 12 },
        { header: 'Site', key: 'site', width: 25 },
      ];
      filename = `HSE_Audits_${new Date().toISOString().slice(0, 10)}`;
    } else if (type === 'drills') {
      const records = await this.database.db.query.hseDrills.findMany({
        orderBy: [desc(hseDrills.drillDate)],
      });
      data = records.map(r => ({
        type: r.drillType,
        date: r.drillDate,
        location: r.location,
        duration: r.durationMinutes?.toString() || '—',
        participants: r.participantsCount.toString(),
        supervisor: r.supervisor || '',
      }));
      title = 'Emergency Response Drills Log';
      cols = [
        { header: 'Drill Type', key: 'type', width: 15 },
        { header: 'Date', key: 'date', width: 15 },
        { header: 'Location', key: 'location', width: 25 },
        { header: 'Duration (m)', key: 'duration', width: 15 },
        { header: 'Participants', key: 'participants', width: 15 },
        { header: 'Supervisor', key: 'supervisor', width: 25 },
      ];
      filename = `HSE_Drills_${new Date().toISOString().slice(0, 10)}`;
    }

    if (format === 'excel') {
      return ExportUtils.toExcel(reply, filename, data, cols);
    } else if (format === 'pdf') {
      return ExportUtils.toPdf(reply, filename, title, data, cols);
    } else {
      return ExportUtils.toCsv(reply, filename, data);
    }
  }
}
