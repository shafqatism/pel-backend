import { Controller, Get, Res, Query, UseGuards } from '@nestjs/common';
import { FastifyReply } from 'fastify';
import { ApiTags, ApiOperation, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { LandRentalReportsService } from '../services/land-rental-reports.service';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../roles/permissions.guard';
import { RequirePermissions } from '../../roles/permissions.decorator';

@ApiTags('Land Rental - Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('land-rental-management')
export class LandRentalReportsController {
  constructor(private readonly svc: LandRentalReportsService) {}

  @Get('export')
  @ApiOperation({ summary: 'Export land rental agreements data' })
  @ApiQuery({ name: 'format', enum: ['csv', 'excel', 'pdf'], required: false })
  @RequirePermissions({ module: 'land-rental', action: 'read' })
  async export(
    @Query('format') format: 'csv' | 'excel' | 'pdf' = 'csv',
    @Res() reply: FastifyReply,
  ) {
    return this.svc.exportData(format, reply);
  }
}
