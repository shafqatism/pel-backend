import { Module } from '@nestjs/common';
import { DropdownsService } from './services/dropdowns.service';
import { DropdownsController } from './controllers/dropdowns.controller';
import { DatabaseModule } from '../../database/database.module';

@Module({
  imports: [DatabaseModule],
  controllers: [DropdownsController],
  providers: [DropdownsService],
  exports: [DropdownsService],
})
export class DropdownsModule {}
