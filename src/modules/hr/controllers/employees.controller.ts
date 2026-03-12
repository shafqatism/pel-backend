import { Controller, Get, Post, Patch, Delete, Param, Body, Query, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { EmployeesService } from '../services/employees.service';
import { CreateEmployeeDto, UpdateEmployeeDto, EmployeeQueryDto } from '../dto';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../roles/permissions.guard';
import { RequirePermissions } from '../../roles/permissions.decorator';

@ApiTags('hr - employees')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('hr/employees')
export class EmployeesController {
  constructor(private readonly svc: EmployeesService) {}

  @Post() 
  @ApiOperation({ summary: 'Create employee' })
  @RequirePermissions({ module: 'hr', action: 'create' })
  create(@Body() dto: CreateEmployeeDto) { return this.svc.create(dto); }

  @Post('bulk')
  @ApiOperation({ summary: 'Create multiple employees from imported data' })
  @RequirePermissions({ module: 'hr', action: 'create' })
  createBulk(@Body() dtos: CreateEmployeeDto[]) { return this.svc.createBulk(dtos); }

  @Get() 
  @ApiOperation({ summary: 'Get all employees (paginated)' })
  @RequirePermissions({ module: 'hr', action: 'read' })
  findAll(@Query() query: EmployeeQueryDto) { return this.svc.findAll(query); }

  @Get('stats') 
  @ApiOperation({ summary: 'Employee statistics' })
  @RequirePermissions({ module: 'hr', action: 'read' })
  getStats() { return this.svc.getStats(); }

  @Get('dropdown') 
  @ApiOperation({ summary: 'Active employees for dropdowns' })
  @RequirePermissions({ module: 'hr', action: 'read' })
  getDropdownList() { return this.svc.getDropdownList(); }

  @Get(':id') 
  @ApiOperation({ summary: 'Get employee details' })
  @RequirePermissions({ module: 'hr', action: 'read' })
  findOne(@Param('id', ParseUUIDPipe) id: string) { return this.svc.findOne(id); }

  @Patch(':id') 
  @ApiOperation({ summary: 'Update employee' })
  @RequirePermissions({ module: 'hr', action: 'update' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateEmployeeDto) { return this.svc.update(id, dto); }

  @Delete(':id') 
  @ApiOperation({ summary: 'Delete employee' })
  @RequirePermissions({ module: 'hr', action: 'delete' })
  remove(@Param('id', ParseUUIDPipe) id: string) { return this.svc.remove(id); }
}
