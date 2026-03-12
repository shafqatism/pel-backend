import { Controller, Get, Post, Patch, Delete, Param, Body, Query, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { FoodService } from '../services/food.service';
import { CreateFoodMessDto, UpdateFoodMessDto, FoodMessQueryDto } from '../dto';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../roles/permissions.guard';
import { RequirePermissions } from '../../roles/permissions.decorator';

@ApiTags('food-mess')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('food')
export class FoodController {
  constructor(private readonly svc: FoodService) {}

  @Post()
  @ApiOperation({ summary: 'Log a meal entry' })
  @RequirePermissions({ module: 'food', action: 'create' })
  create(@Body() dto: CreateFoodMessDto) {
    return this.svc.create(dto);
  }

  @Post('bulk')
  @ApiOperation({ summary: 'Log multiple meal entries' })
  @RequirePermissions({ module: 'food', action: 'create' })
  createBulk(@Body() dtos: CreateFoodMessDto[]) {
    return this.svc.createBulk(dtos);
  }

  @Get()
  @ApiOperation({ summary: 'Get all meal logs' })
  @RequirePermissions({ module: 'food', action: 'read' })
  findAll(@Query() query: FoodMessQueryDto) {
    return this.svc.findAll(query);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Meal statistics' })
  @RequirePermissions({ module: 'food', action: 'read' })
  getStats() {
    return this.svc.getStats();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get single meal log' })
  @RequirePermissions({ module: 'food', action: 'read' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.svc.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update meal log' })
  @RequirePermissions({ module: 'food', action: 'update' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateFoodMessDto) {
    return this.svc.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete meal log' })
  @RequirePermissions({ module: 'food', action: 'delete' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.svc.remove(id);
  }
}
