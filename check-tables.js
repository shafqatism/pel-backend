const { Client } = require('pg');
const url = 'postgresql://neondb_owner:npg_Fm5n3kfToQEO@ep-quiet-smoke-aiox45tv-pooler.c-4.us-east-1.aws.neon.tech/neondb?sslmode=require';

async function check() {
  const client = new Client({ connectionString: url });
  try {
    await client.connect();
    const res = await client.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'");
    console.log('TABLES:', res.rows.map(r => r.table_name));
    await client.end();
  } catch (err) {
    console.error('FAILED:', err.message);
  }
}

check();
