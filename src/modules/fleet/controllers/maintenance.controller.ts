import { Controller, Get, Post, Patch, Delete, Param, Body, Query, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { MaintenanceService } from '../services/maintenance.service';
import { CreateMaintenanceDto, UpdateMaintenanceDto, MaintenanceQueryDto } from '../dto';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../roles/permissions.guard';
import { RequirePermissions } from '../../roles/permissions.decorator';

@ApiTags('fleet - maintenance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('fleet/maintenance')
export class MaintenanceController {
  constructor(private readonly svc: MaintenanceService) {}

  @Post() @ApiOperation({ summary: 'Create maintenance record' })
  @RequirePermissions({ module: 'fleet', action: 'create' })
  create(@Body() dto: CreateMaintenanceDto) { return this.svc.create(dto); }

  @Post('bulk') @ApiOperation({ summary: 'Import multiple maintenance records' })
  @RequirePermissions({ module: 'fleet', action: 'create' })
  createBulk(@Body() dtos: CreateMaintenanceDto[]) { return this.svc.createBulk(dtos); }

  @Get() @ApiOperation({ summary: 'Get maintenance records (paginated)' })
  @RequirePermissions({ module: 'fleet', action: 'read' })
  findAll(@Query() query: MaintenanceQueryDto) { return this.svc.findAll(query); }

  @Get(':id') @ApiOperation({ summary: 'Get maintenance record' })
  @RequirePermissions({ module: 'fleet', action: 'read' })
  findOne(@Param('id', ParseUUIDPipe) id: string) { return this.svc.findOne(id); }

  @Patch(':id') @ApiOperation({ summary: 'Update maintenance record' })
  @RequirePermissions({ module: 'fleet', action: 'update' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateMaintenanceDto) { return this.svc.update(id, dto); }

  @Delete(':id') @ApiOperation({ summary: 'Delete maintenance record' })
  @RequirePermissions({ module: 'fleet', action: 'delete' })
  remove(@Param('id', ParseUUIDPipe) id: string) { return this.svc.remove(id); }
}
