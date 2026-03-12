import { Controller, Get, Post, Patch, Delete, Param, Body, Query, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { SitesService } from '../services/sites.service';
import { CreateSiteDto, UpdateSiteDto, SiteQueryDto } from '../dto';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../roles/permissions.guard';
import { RequirePermissions } from '../../roles/permissions.decorator';

@ApiTags('project-sites')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('project-sites')
export class SitesController {
  constructor(private readonly svc: SitesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a project site' })
  @RequirePermissions({ module: 'sites', action: 'create' })
  create(@Body() dto: CreateSiteDto) {
    return this.svc.create(dto);
  }

  @Post('bulk')
  @ApiOperation({ summary: 'Import multiple project sites' })
  @RequirePermissions({ module: 'sites', action: 'create' })
  createBulk(@Body() dtos: CreateSiteDto[]) {
    return this.svc.createBulk(dtos);
  }

  @Get()
  @ApiOperation({ summary: 'Get all sites (paginated)' })
  @RequirePermissions({ module: 'sites', action: 'read' })
  findAll(@Query() query: SiteQueryDto) {
    return this.svc.findAll(query);
  }

  @Get('dropdown')
  @ApiOperation({ summary: 'Get sites list for dropdowns (id + siteName)' })
  @RequirePermissions({ module: 'sites', action: 'read' })
  dropdown() {
    return this.svc.getDropdown();
  }

  @Get('stats')
  @ApiOperation({ summary: 'Site statistics for dashboard' })
  @RequirePermissions({ module: 'sites', action: 'read' })
  getStats() {
    return this.svc.getStats();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get site details' })
  @RequirePermissions({ module: 'sites', action: 'read' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.svc.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update site' })
  @RequirePermissions({ module: 'sites', action: 'update' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateSiteDto) {
    return this.svc.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete site' })
  @RequirePermissions({ module: 'sites', action: 'delete' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.svc.remove(id);
  }
}
