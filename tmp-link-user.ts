import { NestFactory } from '@nestjs/core';
import { AppModule } from './src/app.module';
import { DatabaseService } from './src/database/database.service';
import { users, employees } from './src/database/schema';
import { eq } from 'drizzle-orm';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const dbSvc = app.get(DatabaseService);

  const adminEmail = 'admin@pelexploration.com.pk';
  const employeeNames = ['Ahmed Khan', 'Sara Ali'];

  const admin = await dbSvc.db.query.users.findFirst({
    where: eq(users.email, adminEmail),
  });

  const employee = await dbSvc.db.query.employees.findFirst({
    where: eq(employees.fullName, employeeNames[0]),
  });

  if (admin && employee) {
    await dbSvc.db.update(users)
      .set({ employeeId: employee.id })
      .where(eq(users.id, admin.id));
    console.log(`Linked ${adminEmail} to employee ${employee.fullName}`);
  } else {
    console.log('Admin or Employee not found');
  }

  await app.close();
}

bootstrap();
