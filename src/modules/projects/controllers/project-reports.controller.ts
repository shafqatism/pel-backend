import { Controller, Get, Param, Res, Query, UseGuards } from '@nestjs/common';
import { FastifyReply } from 'fastify';
import { ApiTags, ApiOperation, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { ProjectReportsService } from '../services/project-reports.service';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../roles/permissions.guard';
import { RequirePermissions } from '../../roles/permissions.decorator';

@ApiTags('Projects - Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('projects-management')
export class ProjectReportsController {
  constructor(private readonly svc: ProjectReportsService) {}

  @Get('export/:type')
  @ApiOperation({ summary: 'Export Projects data. type = projects|sites' })
  @ApiQuery({ name: 'format', enum: ['csv', 'excel', 'pdf'], required: false })
  @RequirePermissions({ module: 'projects', action: 'read' })
  async export(
    @Param('type') type: string,
    @Query('format') format: 'csv' | 'excel' | 'pdf' = 'csv',
    @Res() reply: FastifyReply,
  ) {
    return this.svc.exportData(type, format, reply);
  }
}
