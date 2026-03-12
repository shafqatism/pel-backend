import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { SeederService } from './seeder.service';
import { DatabaseModule } from '../../database/database.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    DatabaseModule
  ],
  providers: [SeederService],
  exports: [SeederService],
})
export class SeederModule {}
