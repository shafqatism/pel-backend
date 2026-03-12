import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';
import { landRentals } from '../../../database/schema';
import { desc } from 'drizzle-orm';
import { FastifyReply } from 'fastify';
import { ExportUtils } from '../../../common/utils/export.utils';

@Injectable()
export class LandRentalReportsService {
  constructor(private readonly database: DatabaseService) {}

  async exportData(format: 'csv' | 'excel' | 'pdf', reply: FastifyReply) {
    const dataRaw = await this.database.db.query.landRentals.findMany({
      with: { site: true },
      orderBy: [desc(landRentals.createdAt)],
    });

    const data = dataRaw.map((l) => ({
      owner: l.landOwnerName,
      cnic: l.landOwnerCnic ?? '',
      site: l.site?.siteName ?? '',
      location: l.location ?? '',
      startDate: l.leaseStartDate,
      endDate: l.leaseEndDate ?? '',
      area: l.areaAcres ? `${l.areaAcres} Acres` : '',
      rent: l.yearlyRent.toString(),
      status: l.status,
    }));

    const title = 'Land Rental Agreements Directory';
    const cols = [
      { header: 'Land Owner', key: 'owner', width: 25 },
      { header: 'CNIC', key: 'cnic', width: 18 },
      { header: 'Site', key: 'site', width: 20 },
      { header: 'Location', key: 'location', width: 25 },
      { header: 'Start Date', key: 'startDate', width: 15 },
      { header: 'End Date', key: 'endDate', width: 15 },
      { header: 'Area', key: 'area', width: 12 },
      { header: 'Yearly Rent', key: 'rent', width: 15 },
      { header: 'Status', key: 'status', width: 12 },
    ];

    const filename = `PEL_LandRentals_${new Date().toISOString().slice(0, 10)}`;

    if (format === 'excel') {
      return ExportUtils.toExcel(reply, filename, data, cols);
    } else if (format === 'pdf') {
      return ExportUtils.toPdf(reply, filename, title, data, cols);
    } else {
      return ExportUtils.toCsv(reply, filename, data);
    }
  }
}
