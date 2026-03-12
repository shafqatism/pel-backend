import { Controller, Get, Post, Body, Patch, Param, Delete, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ProjectsService } from '../services/projects.service';
import { CreateProjectDto, UpdateProjectDto, ProjectQueryDto } from '../dto';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../roles/permissions.guard';
import { RequirePermissions } from '../../roles/permissions.decorator';

@ApiTags('Projects')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new project/block' })
  @RequirePermissions({ module: 'projects', action: 'create' })
  create(@Body() createProjectDto: CreateProjectDto) {
    return this.projectsService.create(createProjectDto);
  }

  @Post('bulk')
  @ApiOperation({ summary: 'Import multiple projects' })
  @RequirePermissions({ module: 'projects', action: 'create' })
  createBulk(@Body() createProjectDtos: CreateProjectDto[]) {
    return this.projectsService.createBulk(createProjectDtos);
  }

  @Get()
  @ApiOperation({ summary: 'Get all projects' })
  @RequirePermissions({ module: 'projects', action: 'read' })
  findAll(@Query() query: ProjectQueryDto) {
    return this.projectsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get project by ID' })
  @RequirePermissions({ module: 'projects', action: 'read' })
  findOne(@Param('id') id: string) {
    return this.projectsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update project' })
  @RequirePermissions({ module: 'projects', action: 'update' })
  update(@Param('id') id: string, @Body() updateProjectDto: UpdateProjectDto) {
    return this.projectsService.update(id, updateProjectDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete project' })
  @RequirePermissions({ module: 'projects', action: 'delete' })
  remove(@Param('id') id: string) {
    return this.projectsService.remove(id);
  }
}
