import { Pool } from 'pg';
import * as fs from 'fs';
import 'dotenv/config';

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const res = await pool.query(`
    SELECT table_name, column_name, data_type 
    FROM information_schema.columns 
    WHERE table_schema = 'public'
    ORDER BY table_name, column_name;
  `);
  const output = res.rows.map(row => `${row.table_name}.${row.column_name} (${row.data_type})`).join('\n');
  fs.writeFileSync('db-schema-debug.txt', output);
  await pool.end();
}

main().catch(console.error);
