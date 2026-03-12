import { Controller, Get, Post, Patch, Delete, Param, Body, Query, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { DocumentsService } from '../services/documents.service';
import { CreateDocumentDto, UpdateDocumentDto, DocumentQueryDto } from '../dto';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../roles/permissions.guard';
import { RequirePermissions } from '../../roles/permissions.decorator';

@ApiTags('documents')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('documents')
export class DocumentsController {
  constructor(private readonly svc: DocumentsService) {}

  @Post()
  @ApiOperation({ summary: 'Register/Upload document' })
  @RequirePermissions({ module: 'documents', action: 'create' })
  create(@Body() dto: CreateDocumentDto) {
    return this.svc.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all documents' })
  @RequirePermissions({ module: 'documents', action: 'read' })
  findAll(@Query() query: DocumentQueryDto) {
    return this.svc.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get document details' })
  @RequirePermissions({ module: 'documents', action: 'read' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.svc.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update document metadata' })
  @RequirePermissions({ module: 'documents', action: 'update' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateDocumentDto) {
    return this.svc.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete document' })
  @RequirePermissions({ module: 'documents', action: 'delete' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.svc.remove(id);
  }
}
