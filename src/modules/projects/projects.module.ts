import { Module } from '@nestjs/common';
import { ProjectsService } from './services/projects.service';
import { ProjectsController } from './controllers/projects.controller';
import { DatabaseModule } from '../../database/database.module';
import { AttachmentsModule } from '../attachments/attachments.module';

import { ProjectReportsController } from './controllers/project-reports.controller';
import { ProjectReportsService } from './services/project-reports.service';

@Module({
  imports: [DatabaseModule, AttachmentsModule],
  controllers: [ProjectsController, ProjectReportsController],
  providers: [ProjectsService, ProjectReportsService],
  exports: [ProjectsService],
})
export class ProjectsModule {}
