import { Controller, Get, Res, Query, Param, UseGuards } from '@nestjs/common';
import { FastifyReply } from 'fastify';
import { ApiTags, ApiOperation, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { HseReportsService } from '../services/hse-reports.service';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../roles/permissions.guard';
import { RequirePermissions } from '../../roles/permissions.decorator';

@ApiTags('HSE - Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('hse-management')
export class HseReportsController {
  constructor(private readonly svc: HseReportsService) {}

  @Get('export/:type')
  @ApiOperation({ summary: 'Export HSE data (incidents, audits, or drills)' })
  @ApiQuery({ name: 'format', enum: ['csv', 'excel', 'pdf'], required: false })
  @RequirePermissions({ module: 'hse', action: 'read' })
  async export(
    @Param('type') type: 'incidents' | 'audits' | 'drills',
    @Query('format') format: 'csv' | 'excel' | 'pdf' = 'csv',
    @Res() reply: FastifyReply,
  ) {
    return this.svc.exportData(type, format, reply);
  }
}
