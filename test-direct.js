const { Client } = require('pg');
const url = 'postgresql://neondb_owner:npg_Fm5n3kfToQEO@ep-quiet-smoke-aiox45tv.us-east-1.aws.neon.tech/neondb?sslmode=require';

async function test() {
  const client = new Client({ connectionString: url });
  try {
    await client.connect();
    console.log('DIRECT CONNECT SUCCESS');
    await client.end();
  } catch (err) {
    console.log('DIRECT CONNECT FAILED:', err.message);
  }
}

test();
