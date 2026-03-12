import { Module } from '@nestjs/common';
import { CompaniesService } from './services/companies.service';
import { CompaniesController } from './controllers/companies.controller';

import { CompanyReportsController } from './controllers/company-reports.controller';
import { CompanyReportsService } from './services/company-reports.service';

@Module({
  controllers: [CompaniesController, CompanyReportsController],
  providers: [CompaniesService, CompanyReportsService],
  exports: [CompaniesService],
})
export class CompaniesModule {}
