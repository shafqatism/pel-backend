import { Controller, Get, Post, Patch, Delete, Param, Body, Query, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { VehiclesService } from '../services/vehicles.service';
import { CreateVehicleDto, UpdateVehicleDto, VehicleQueryDto } from '../dto';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../roles/permissions.guard';
import { RequirePermissions } from '../../roles/permissions.decorator';

@ApiTags('fleet - vehicles')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('fleet/vehicles')
export class VehiclesController {
  constructor(private readonly svc: VehiclesService) {}

  @Post()
  @ApiOperation({ summary: 'Register a new vehicle' })
  @ApiResponse({ status: 201, description: 'Vehicle registered' })
  @RequirePermissions({ module: 'fleet', action: 'create' })
  create(@Body() dto: CreateVehicleDto) {
    return this.svc.create(dto);
  }

  @Post('bulk')
  @ApiOperation({ summary: 'Register multiple vehicles from imported data' })
  @RequirePermissions({ module: 'fleet', action: 'create' })
  createBulk(@Body() dtos: CreateVehicleDto[]) { 
    return this.svc.createBulk(dtos); 
  }

  @Get()
  @ApiOperation({ summary: 'Get all vehicles (paginated, filterable)' })
  @RequirePermissions({ module: 'fleet', action: 'read' })
  findAll(@Query() query: VehicleQueryDto) {
    return this.svc.findAll(query);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Fleet summary statistics' })
  @RequirePermissions({ module: 'fleet', action: 'read' })
  getSummary() {
    return this.svc.getSummary();
  }

  @Get('dropdown')
  @ApiOperation({ summary: 'Active vehicles for dropdowns' })
  @RequirePermissions({ module: 'fleet', action: 'read' })
  getDropdownList() {
    return this.svc.getDropdownList();
  }

  @Get('compliance')
  @ApiOperation({ summary: 'Vehicles with expiring documents' })
  @RequirePermissions({ module: 'fleet', action: 'read' })
  getComplianceAlerts() {
    return this.svc.getComplianceAlerts();
  }

  @Get('maintenance-predictions')
  @ApiOperation({ summary: 'AI-predicted maintenance dates' })
  @RequirePermissions({ module: 'fleet', action: 'read' })
  getMaintenancePredictions() {
    return this.svc.getMaintenancePredictions();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get single vehicle with relations' })
  @RequirePermissions({ module: 'fleet', action: 'read' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.svc.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update vehicle' })
  @RequirePermissions({ module: 'fleet', action: 'update' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateVehicleDto) {
    return this.svc.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete vehicle' })
  @RequirePermissions({ module: 'fleet', action: 'delete' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.svc.remove(id);
  }
}
