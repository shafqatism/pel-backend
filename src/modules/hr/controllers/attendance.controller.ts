import { Controller, Get, Post, Body, Query, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AttendanceService } from '../services/attendance.service';
import { CreateAttendanceDto, AttendanceQueryDto } from '../dto';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../roles/permissions.guard';
import { RequirePermissions } from '../../roles/permissions.decorator';

@ApiTags('hr - attendance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('hr/attendance')
export class AttendanceController {
  constructor(private readonly svc: AttendanceService) {}

  @Post() 
  @ApiOperation({ summary: 'Log attendance' })
  @RequirePermissions({ module: 'hr', action: 'create' })
  create(@Body() dto: CreateAttendanceDto) { return this.svc.create(dto); }

  @Get() 
  @ApiOperation({ summary: 'Get attendance records' })
  @RequirePermissions({ module: 'hr', action: 'read' })
  findAll(@Query() query: AttendanceQueryDto) { return this.svc.findAll(query); }

  @Patch(':id') 
  @ApiOperation({ summary: 'Update attendance record' })
  @RequirePermissions({ module: 'hr', action: 'update' })
  update(@Param('id') id: string, @Body() dto: Partial<CreateAttendanceDto>) {
    return this.svc.update(id, dto);
  }

  @Delete(':id') 
  @ApiOperation({ summary: 'Delete attendance record' })
  @RequirePermissions({ module: 'hr', action: 'delete' })
  remove(@Param('id') id: string) {
    return this.svc.remove(id);
  }

  @Get('stats') 
  @ApiOperation({ summary: 'Today\'s attendance stats' })
  @RequirePermissions({ module: 'hr', action: 'read' })
  getStats() { return this.svc.getStats(); }

  @Get('headcount') 
  @ApiOperation({ summary: 'Get present count for site/date' })
  @RequirePermissions({ module: 'hr', action: 'read' })
  getHeadcount(@Query('site') site: string, @Query('date') date: string) {
    return this.svc.getHeadcount(site, date);
  }
}
