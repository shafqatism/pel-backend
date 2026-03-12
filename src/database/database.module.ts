import { Global, Module } from '@nestjs/common';
import { DatabaseService } from './database.service';

/**
 * Global database module — provides DrizzleDB to all modules.
 * Import this once in AppModule; all feature modules receive DatabaseService automatically.
 */
@Global()
@Module({
  providers: [DatabaseService],
  exports: [DatabaseService],
})
export class DatabaseModule {}
