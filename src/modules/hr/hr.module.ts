import { Module } from '@nestjs/common';
import { EmployeesService } from './services/employees.service';
import { AttendanceService } from './services/attendance.service';
import { EmployeesController } from './controllers/employees.controller';
import { AttendanceController } from './controllers/attendance.controller';
import { HrReportsController } from './controllers/hr-reports.controller';
import { HrReportsService } from './services/hr-reports.service';

@Module({
  controllers: [EmployeesController, AttendanceController, HrReportsController],
  providers: [EmployeesService, AttendanceService, HrReportsService],
  exports: [EmployeesService],
})
export class HrModule {}
