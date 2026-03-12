import { NestFactory } from '@nestjs/core';
import { SeederModule } from './src/modules/seeder/seeder.module';
import { SeederService } from './src/modules/seeder/seeder.service';
import { DatabaseService } from './src/database/database.service';
import { hseIncidents, expenses, vehicles, employees, projectSites, users } from './src/database/schema';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(SeederModule);
  const seeder = app.get(SeederService);
  const database = app.get(DatabaseService);

  console.log('Cleaning up database...');
  // Delete in order to avoid FK issues
  await database.db.delete(hseIncidents);
  await database.db.delete(expenses);
  await database.db.delete(vehicles);
  await database.db.delete(employees);
  await database.db.delete(projectSites);
  await database.db.delete(users);
  
  console.log('Starting seeding...');
  await seeder.seed();
  
  console.log('Cleanup and Seeding finished successfully!');
  await app.close();
}
bootstrap().catch(err => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
