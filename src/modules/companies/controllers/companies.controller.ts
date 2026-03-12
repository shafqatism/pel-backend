import { Controller, Get, Post, Body, Patch, Param, Delete, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CompaniesService } from '../services/companies.service';
import { CreateCompanyDto, UpdateCompanyDto } from '../dto/company.dto';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../roles/permissions.guard';
import { RequirePermissions } from '../../roles/permissions.decorator';

@ApiTags('companies')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('companies')
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Post()
  @ApiOperation({ summary: 'Register a new company' })
  @RequirePermissions({ module: 'companies', action: 'create' })
  create(@Body() createCompanyDto: CreateCompanyDto) {
    return this.companiesService.create(createCompanyDto);
  }

  @Post('bulk')
  @ApiOperation({ summary: 'Bulk register companies' })
  @RequirePermissions({ module: 'companies', action: 'create' })
  createBulk(@Body() dtos: CreateCompanyDto[]) {
    return this.companiesService.createBulk(dtos);
  }

  @Get()
  @ApiOperation({ summary: 'List all registered companies' })
  @RequirePermissions({ module: 'companies', action: 'read' })
  findAll(@Query() query: any) {
    return this.companiesService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get details of a specific company' })
  @RequirePermissions({ module: 'companies', action: 'read' })
  findOne(@Param('id') id: string) {
    return this.companiesService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update company information' })
  @RequirePermissions({ module: 'companies', action: 'update' })
  update(@Param('id') id: string, @Body() updateCompanyDto: UpdateCompanyDto) {
    return this.companiesService.update(id, updateCompanyDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Remove a company from registry' })
  @RequirePermissions({ module: 'companies', action: 'delete' })
  remove(@Param('id') id: string) {
    return this.companiesService.remove(id);
  }
}
