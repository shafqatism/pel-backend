import { Controller, Get, Post, Patch, Delete, Body, Query, Param, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FuelService } from '../services/fuel.service';
import { CreateFuelLogDto, UpdateFuelLogDto, FuelQueryDto } from '../dto';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../roles/permissions.guard';
import { RequirePermissions } from '../../roles/permissions.decorator';

@ApiTags('fleet - fuel')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('fleet/fuel')
export class FuelController {
  constructor(private readonly svc: FuelService) {}

  @Post() @ApiOperation({ summary: 'Log fuel entry' })
  @RequirePermissions({ module: 'fleet', action: 'create' })
  create(@Body() dto: CreateFuelLogDto) { return this.svc.create(dto); }

  @Post('bulk') @ApiOperation({ summary: 'Bulk log fuel entries' })
  @RequirePermissions({ module: 'fleet', action: 'create' })
  createBulk(@Body() dtos: CreateFuelLogDto[]) { return this.svc.createBulk(dtos); }

  @Get() @ApiOperation({ summary: 'Get fuel logs (paginated)' })
  @RequirePermissions({ module: 'fleet', action: 'read' })
  findAll(@Query() query: FuelQueryDto) { return this.svc.findAll(query); }

  @Get('stats') @ApiOperation({ summary: 'Fuel consumption statistics' })
  @RequirePermissions({ module: 'fleet', action: 'read' })
  getStats() { return this.svc.getStats(); }

  @Get(':id') @ApiOperation({ summary: 'Get fuel log details' })
  @RequirePermissions({ module: 'fleet', action: 'read' })
  findOne(@Param('id', ParseUUIDPipe) id: string) { return this.svc.findOne(id); }

  @Patch(':id') @ApiOperation({ summary: 'Update fuel log' })
  @RequirePermissions({ module: 'fleet', action: 'update' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateFuelLogDto) { return this.svc.update(id, dto); }

  @Delete(':id') @ApiOperation({ summary: 'Delete fuel log' })
  @RequirePermissions({ module: 'fleet', action: 'delete' })
  remove(@Param('id', ParseUUIDPipe) id: string) { return this.svc.remove(id); }
}
