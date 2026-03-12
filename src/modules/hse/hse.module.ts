import { Module } from '@nestjs/common';
import { HseService } from './services/hse.service';
import { HseController } from './controllers/hse.controller';

import { HseReportsController } from './controllers/hse-reports.controller';
import { HseReportsService } from './services/hse-reports.service';

@Module({
  controllers: [HseController, HseReportsController],
  providers: [HseService, HseReportsService],
  exports: [HseService],
})
export class HseModule {}
