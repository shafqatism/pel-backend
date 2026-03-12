import { Controller, Get, Post, Body, Query, UseGuards, Patch, Param, Delete } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { HseService } from '../services/hse.service';
import { CreateIncidentDto, CreateAuditDto, CreateDrillDto, HseQueryDto } from '../dto';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../roles/permissions.guard';
import { RequirePermissions } from '../../roles/permissions.decorator';

@ApiTags('hse')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('hse')
export class HseController {
  constructor(private readonly hseService: HseService) {}

  @Post('incidents')
  @ApiOperation({ summary: 'Log a new safety incident' })
  @RequirePermissions({ module: 'hse', action: 'create' })
  createIncident(@Body() dto: CreateIncidentDto) {
    return this.hseService.createIncident(dto);
  }

  @Post('incidents/bulk')
  @ApiOperation({ summary: 'Bulk log safety incidents' })
  @RequirePermissions({ module: 'hse', action: 'create' })
  createBulkIncidents(@Body() dtos: CreateIncidentDto[]) {
    return this.hseService.createBulkIncidents(dtos);
  }

  @Get('incidents')
  @ApiOperation({ summary: 'List safety incidents' })
  @RequirePermissions({ module: 'hse', action: 'read' })
  findAllIncidents(@Query() query: HseQueryDto) {
    return this.hseService.findAllIncidents(query);
  }

  @Patch('incidents/:id')
  @ApiOperation({ summary: 'Update a safety incident' })
  @RequirePermissions({ module: 'hse', action: 'update' })
  updateIncident(@Param('id') id: string, @Body() dto: Partial<CreateIncidentDto>) {
    return this.hseService.updateIncident(id, dto);
  }

  @Delete('incidents/:id')
  @ApiOperation({ summary: 'Delete a safety incident' })
  @RequirePermissions({ module: 'hse', action: 'delete' })
  removeIncident(@Param('id') id: string) {
    return this.hseService.removeIncident(id);
  }

  @Post('audits')
  @ApiOperation({ summary: 'Log a safety audit' })
  @RequirePermissions({ module: 'hse', action: 'create' })
  createAudit(@Body() dto: CreateAuditDto) {
    return this.hseService.createAudit(dto);
  }

  @Post('audits/bulk')
  @ApiOperation({ summary: 'Bulk log safety audits' })
  @RequirePermissions({ module: 'hse', action: 'create' })
  createBulkAudits(@Body() dtos: CreateAuditDto[]) {
    return this.hseService.createBulkAudits(dtos);
  }

  @Get('audits')
  @ApiOperation({ summary: 'List safety audits' })
  @RequirePermissions({ module: 'hse', action: 'read' })
  findAllAudits(@Query() query: HseQueryDto) {
    return this.hseService.findAllAudits(query);
  }

  @Patch('audits/:id')
  @ApiOperation({ summary: 'Update a safety audit' })
  @RequirePermissions({ module: 'hse', action: 'update' })
  updateAudit(@Param('id') id: string, @Body() dto: Partial<CreateAuditDto>) {
    return this.hseService.updateAudit(id, dto);
  }

  @Delete('audits/:id')
  @ApiOperation({ summary: 'Delete a safety audit' })
  @RequirePermissions({ module: 'hse', action: 'delete' })
  removeAudit(@Param('id') id: string) {
    return this.hseService.removeAudit(id);
  }

  @Post('drills')
  @ApiOperation({ summary: 'Log an HSE drill' })
  @RequirePermissions({ module: 'hse', action: 'create' })
  createDrill(@Body() dto: CreateDrillDto) {
    return this.hseService.createDrill(dto);
  }

  @Post('drills/bulk')
  @ApiOperation({ summary: 'Bulk log HSE drills' })
  @RequirePermissions({ module: 'hse', action: 'create' })
  createBulkDrills(@Body() dtos: CreateDrillDto[]) {
    return this.hseService.createBulkDrills(dtos);
  }

  @Get('drills')
  @ApiOperation({ summary: 'List HSE drills' })
  @RequirePermissions({ module: 'hse', action: 'read' })
  findAllDrills(@Query() query: HseQueryDto) {
    return this.hseService.findAllDrills(query);
  }

  @Patch('drills/:id')
  @ApiOperation({ summary: 'Update an HSE drill' })
  @RequirePermissions({ module: 'hse', action: 'update' })
  updateDrill(@Param('id') id: string, @Body() dto: Partial<CreateDrillDto>) {
    return this.hseService.updateDrill(id, dto);
  }

  @Delete('drills/:id')
  @ApiOperation({ summary: 'Delete an HSE drill' })
  @RequirePermissions({ module: 'hse', action: 'delete' })
  removeDrill(@Param('id') id: string) {
    return this.hseService.removeDrill(id);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get HSE analytics statistics' })
  @RequirePermissions({ module: 'hse', action: 'read' })
  getStats() {
    return this.hseService.getStats();
  }
}
