const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const url = 'postgresql://neondb_owner:npg_Fm5n3kfToQEO@ep-quiet-smoke-aiox45tv.c-4.us-east-1.aws.neon.tech/neondb?sslmode=require';

async function setup() {
  const client = new Client({ connectionString: url });
  try {
    await client.connect();
    console.log('CONNECTED');

    // 1. Explicitly define modules (matching controllers and sidebar)
    const modules = [
      'hr', 
      'fleet', 
      'projects', 
      'sites', 
      'companies', 
      'land-rental', 
      'food', 
      'finance', 
      'documents', 
      'hse', 
      'settings'
    ];
    console.log('Target modules for permissions:', modules);

    // 2. Create or Get Super Admin Role
    let roleId;
    const roleRes = await client.query("SELECT id FROM roles WHERE name = 'Super Admin'");
    if (roleRes.rows.length === 0) {
      roleId = uuidv4();
      await client.query("INSERT INTO roles (id, name, description, \"createdAt\", \"updatedAt\") VALUES ($1, $2, $3, NOW(), NOW())", 
        [roleId, 'Super Admin', 'Full access to all system modules and actions.']);
      console.log('Created Super Admin Role');
    } else {
      roleId = roleRes.rows[0].id;
      console.log('Super Admin Role already exists');
    }

    // 3. Populate Permissions
    const actions = ['read', 'create', 'update', 'delete'];
    console.log('Syncing permissions...');
    
    // Clear existing to ensure "everything"
    await client.query("DELETE FROM permissions WHERE \"roleId\" = $1", [roleId]);
    
    for (const mod of modules) {
      for (const action of actions) {
        await client.query("INSERT INTO permissions (id, \"roleId\", module, action) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING", 
          [uuidv4(), roleId, mod, action]);
      }
    }
    console.log('Permissions synced for all modules.');

    // 4. Assign Admin user to this role
    const adminEmail = 'admin@pelexploration.com.pk';
    await client.query("UPDATE users SET \"roleId\" = $1 WHERE email = $2", [roleId, adminEmail]);
    console.log(`Assigned ${adminEmail} to Super Admin role.`);

    await client.end();
  } catch (err) {
    console.error('FAILED:', err.message);
    process.exit(1);
  }
}

setup();
