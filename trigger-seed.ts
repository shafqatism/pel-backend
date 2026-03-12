import { NestFactory } from '@nestjs/core';
import { SeederModule } from './src/modules/seeder/seeder.module';
import { SeederService } from './src/modules/seeder/seeder.service';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(SeederModule);
  const seeder = app.get(SeederService);

  console.log('Running seeder...');
  await seeder.seed();

  console.log('Seed completed!');
  await app.close();
}
bootstrap();
