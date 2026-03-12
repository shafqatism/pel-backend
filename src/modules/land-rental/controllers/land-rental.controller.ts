import { Controller, Get, Post, Patch, Delete, Param, Body, Query, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { LandRentalService } from '../services/land-rental.service';
import { CreateLandRentalDto, UpdateLandRentalDto, LandRentalQueryDto } from '../dto';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../roles/permissions.guard';
import { RequirePermissions } from '../../roles/permissions.decorator';

@ApiTags('land-rentals')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('land-rentals')
export class LandRentalController {
  constructor(private readonly svc: LandRentalService) {}

  @Post()
  @ApiOperation({ summary: 'Create rental agreement' })
  @RequirePermissions({ module: 'land-rental', action: 'create' })
  create(@Body() dto: CreateLandRentalDto) {
    return this.svc.create(dto);
  }

  @Post('bulk')
  @ApiOperation({ summary: 'Bulk create rental agreements' })
  @RequirePermissions({ module: 'land-rental', action: 'create' })
  createBulk(@Body() dtos: CreateLandRentalDto[]) {
    return this.svc.createBulk(dtos);
  }

  @Get()
  @ApiOperation({ summary: 'Get all rentals (paginated)' })
  @RequirePermissions({ module: 'land-rental', action: 'read' })
  findAll(@Query() query: LandRentalQueryDto) {
    return this.svc.findAll(query);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Rental statistics' })
  @RequirePermissions({ module: 'land-rental', action: 'read' })
  getStats() {
    return this.svc.getStats();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get rental details' })
  @RequirePermissions({ module: 'land-rental', action: 'read' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.svc.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update rental agreement' })
  @RequirePermissions({ module: 'land-rental', action: 'update' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateLandRentalDto) {
    return this.svc.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete rental' })
  @RequirePermissions({ module: 'land-rental', action: 'delete' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.svc.remove(id);
  }
}
