import { Controller, Get, Post, Patch, Delete, Param, Body, Query, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TripsService } from '../services/trips.service';
import { CreateTripDto, UpdateTripDto, TripQueryDto } from '../dto';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../roles/permissions.guard';
import { RequirePermissions } from '../../roles/permissions.decorator';

@ApiTags('fleet - trips')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('fleet/trips')
export class TripsController {
  constructor(private readonly svc: TripsService) {}

  @Post() @ApiOperation({ summary: 'Log a new trip' })
  @RequirePermissions({ module: 'fleet', action: 'create' })
  create(@Body() dto: CreateTripDto) { return this.svc.create(dto); }

  @Post('bulk') @ApiOperation({ summary: 'Import multiple trips' })
  @RequirePermissions({ module: 'fleet', action: 'create' })
  createBulk(@Body() dtos: CreateTripDto[]) { return this.svc.createBulk(dtos); }

  @Get() @ApiOperation({ summary: 'Get all trips (paginated)' })
  @RequirePermissions({ module: 'fleet', action: 'read' })
  findAll(@Query() query: TripQueryDto) { return this.svc.findAll(query); }

  @Get(':id') @ApiOperation({ summary: 'Get trip details' })
  @RequirePermissions({ module: 'fleet', action: 'read' })
  findOne(@Param('id', ParseUUIDPipe) id: string) { return this.svc.findOne(id); }

  @Patch(':id') @ApiOperation({ summary: 'Update trip' })
  @RequirePermissions({ module: 'fleet', action: 'update' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateTripDto) { return this.svc.update(id, dto); }

  @Delete(':id') @ApiOperation({ summary: 'Delete trip' })
  @RequirePermissions({ module: 'fleet', action: 'delete' })
  remove(@Param('id', ParseUUIDPipe) id: string) { return this.svc.remove(id); }
}
