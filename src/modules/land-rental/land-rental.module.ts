import { Module } from '@nestjs/common';
import { LandRentalService } from './services/land-rental.service';
import { LandRentalController } from './controllers/land-rental.controller';

import { LandRentalReportsController } from './controllers/land-rental-reports.controller';
import { LandRentalReportsService } from './services/land-rental-reports.service';

@Module({
  controllers: [LandRentalController, LandRentalReportsController],
  providers: [LandRentalService, LandRentalReportsService],
  exports: [LandRentalService],
})
export class LandRentalModule {}
