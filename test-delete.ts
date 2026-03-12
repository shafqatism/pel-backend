import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { employees } from './src/database/schema';
import * as dotenv from 'dotenv';
import { eq } from 'drizzle-orm';
dotenv.config();

async function run() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool, { schema: require('./src/database/schema') });
  const emps = await db.select().from(employees);
  console.log('Employees total:', emps.length);
  const testEmp = emps.find(e => e.fullName === 'Test Employee');
  if (testEmp) {
    console.log('Found Test Employee:', testEmp.id);
    try {
      await db.delete(employees).where(eq(employees.id, testEmp.id));
      console.log('Deleted successfully via DB');
    } catch (e: any) {
      console.error('Error deleting:', e.message);
    }
  } else {
    console.log('Test Employee not found');
  }
  process.exit(0);
}
run();
