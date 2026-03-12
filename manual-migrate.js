const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

const url = 'postgresql://neondb_owner:npg_Fm5n3kfToQEO@ep-quiet-smoke-aiox45tv.c-4.us-east-1.aws.neon.tech/neondb?sslmode=require';
const sqlFile = path.join(__dirname, 'drizzle', 'migrations', '0000_empty_wither.sql');

async function migrate() {
  const client = new Client({ connectionString: url });
  try {
    const content = fs.readFileSync(sqlFile, 'utf8');
    const statements = content.split('--> statement-breakpoint');
    
    await client.connect();
    console.log('CONNECTED');
    
    for (let statement of statements) {
      statement = statement.trim();
      if (!statement) continue;
      console.log('EXECUTING:', statement.substring(0, 50) + '...');
      await client.query(statement);
    }
    
    console.log('MIGRATION COMPLETE');
    await client.end();
  } catch (err) {
    console.error('MIGRATION FAILED:', err.message);
    console.error('AT STATEMENT:', err.statement);
    process.exit(1);
  }
}

migrate();
