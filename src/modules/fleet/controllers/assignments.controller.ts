import { Controller, Get, Post, Patch, Delete, Param, Body, Query, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AssignmentsService } from '../services/assignments.service';
import { CreateAssignmentDto, UpdateAssignmentDto } from '../dto';
import { PaginationQueryDto } from '../../../common/dto';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../roles/permissions.guard';
import { RequirePermissions } from '../../roles/permissions.decorator';

@ApiTags('fleet - assignments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('fleet/assignments')
export class AssignmentsController {
  constructor(private readonly svc: AssignmentsService) {}

  @Post() @ApiOperation({ summary: 'Assign a vehicle' })
  @RequirePermissions({ module: 'fleet', action: 'create' })
  create(@Body() dto: CreateAssignmentDto) { return this.svc.create(dto); }

  @Post('bulk') @ApiOperation({ summary: 'Bulk assign vehicles' })
  @RequirePermissions({ module: 'fleet', action: 'create' })
  createBulk(@Body() dtos: CreateAssignmentDto[]) { return this.svc.createBulk(dtos); }

  @Get() @ApiOperation({ summary: 'Get all assignments' })
  @RequirePermissions({ module: 'fleet', action: 'read' })
  findAll(@Query() query: PaginationQueryDto) { return this.svc.findAll(query); }

  @Get(':id') @ApiOperation({ summary: 'Get assignment details' })
  @RequirePermissions({ module: 'fleet', action: 'read' })
  findOne(@Param('id', ParseUUIDPipe) id: string) { return this.svc.findOne(id); }

  @Patch(':id') @ApiOperation({ summary: 'Update/return assignment' })
  @RequirePermissions({ module: 'fleet', action: 'update' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateAssignmentDto) { return this.svc.update(id, dto); }

  @Delete(':id') @ApiOperation({ summary: 'Delete assignment' })
  @RequirePermissions({ module: 'fleet', action: 'delete' })
  remove(@Param('id', ParseUUIDPipe) id: string) { return this.svc.remove(id); }
}
