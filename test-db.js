const { Client } = require('pg');
const url = 'postgresql://neondb_owner:npg_Fm5n3kfToQEO@ep-quiet-smoke-aiox45tv-pooler.c-4.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

async function test() {
  const client = new Client({ connectionString: url });
  try {
    await client.connect();
    console.log('CONNECTED SUCCESSFUL');
    const res = await client.query('SELECT NOW()');
    console.log('RESULT:', res.rows[0]);
    await client.end();
  } catch (err) {
    console.error('CONNECTION FAILED:', err.message);
    process.exit(1);
  }
}

test();
