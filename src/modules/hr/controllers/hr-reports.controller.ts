import { Controller, Get, Param, Res, Query, UseGuards } from '@nestjs/common';
import { FastifyReply } from 'fastify';
import { ApiTags, ApiOperation, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { HrReportsService } from '../services/hr-reports.service';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../roles/permissions.guard';
import { RequirePermissions } from '../../roles/permissions.decorator';

@ApiTags('hr - reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('hr')
export class HrReportsController {
  constructor(private readonly svc: HrReportsService) {}

  @Get('export/:type')
  @ApiOperation({ summary: 'Export HR data. type = employees|attendance' })
  @ApiQuery({ name: 'format', enum: ['csv', 'excel', 'pdf'], required: false })
  @RequirePermissions({ module: 'hr', action: 'read' })
  async export(
    @Param('type') type: string,
    @Query('format') format: 'csv' | 'excel' | 'pdf' = 'csv',
    @Res() reply: FastifyReply,
  ) {
    return this.svc.exportData(type, format, reply);
  }
}
