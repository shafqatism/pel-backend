import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { RolesService } from './roles.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from './permissions.guard';
import { RequirePermissions } from './permissions.decorator';

@ApiTags('Roles & Permissions')
@Controller('roles')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}
  @RequirePermissions({ module: 'roles', action: 'read' })
  findAll() {
    return this.rolesService.findAll();
  }

  @Get('modules')
  @ApiOperation({ summary: 'Get list of available modules' })
  @RequirePermissions({ module: 'roles', action: 'read' })
  getModules() {
    return this.rolesService.getModules();
  }

  @Get(':id')
  @RequirePermissions({ module: 'roles', action: 'read' })
  findOne(@Param('id') id: string) {
    return this.rolesService.findOne(id);
  }

  @Post()
  @RequirePermissions({ module: 'roles', action: 'create' })
  create(@Body() dto: CreateRoleDto) {
    return this.rolesService.create(dto);
  }

  @Patch(':id')
  @RequirePermissions({ module: 'roles', action: 'update' })
  update(@Param('id') id: string, @Body() dto: CreateRoleDto) {
    return this.rolesService.update(id, dto);
  }

  @Delete(':id')
  @RequirePermissions({ module: 'roles', action: 'delete' })
  remove(@Param('id') id: string) {
    return this.rolesService.delete(id);
  }
}
