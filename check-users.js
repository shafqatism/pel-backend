const { Client } = require('pg');
const url = 'postgresql://neondb_owner:npg_Fm5n3kfToQEO@ep-quiet-smoke-aiox45tv.c-4.us-east-1.aws.neon.tech/neondb?sslmode=require';

async function checkUsers() {
  const client = new Client({ connectionString: url });
  try {
    await client.connect();
    const res = await client.query("SELECT email, role FROM users");
    console.log('USERS:', res.rows);
    await client.end();
  } catch (err) {
    console.error('FAILED:', err.message);
  }
}

checkUsers();
