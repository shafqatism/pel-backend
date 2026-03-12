const { Client } = require('pg');
const url = 'postgresql://neondb_owner:npg_Fm5n3kfToQEO@ep-quiet-smoke-aiox45tv.c-4.us-east-1.aws.neon.tech/neondb?sslmode=require';

async function test() {
  const client = new Client({ connectionString: url });
  try {
    await client.connect();
    console.log('DIRECT CONNECT WITH .C-4 SUCCESS');
    await client.end();
  } catch (err) {
    console.log('DIRECT CONNECT WITH .C-4 FAILED:', err.message);
  }
}

test();
