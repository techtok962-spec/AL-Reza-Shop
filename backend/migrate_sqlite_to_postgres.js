// migrate_sqlite_to_postgres.js
// Simple migration script to copy data from local SQLite (backend/db.sqlite)
// into Postgres (DATABASE_URL). Run with: DATABASE_URL="<pg url>" node migrate_sqlite_to_postgres.js

const sqlite3 = require('sqlite3').verbose();
const { Pool } = require('pg');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, 'db.sqlite');
if (!fs.existsSync(DB_PATH)) {
  console.error('SQLite DB not found at', DB_PATH);
  process.exit(1);
}

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error('Please set DATABASE_URL environment variable to target Postgres');
  process.exit(1);
}

const sqlite = new sqlite3.Database(DB_PATH);
const pool = new Pool({ connectionString: DATABASE_URL, ssl: { rejectUnauthorized: false } });

async function querySqliteAll(sql) {
  return new Promise((res, rej) => {
    sqlite.all(sql, (err, rows) => {
      if (err) return rej(err);
      res(rows);
    });
  });
}

async function copyTable(table, columns, transformRow) {
  console.log('Copying', table);
  const rows = await querySqliteAll(`SELECT ${columns.join(', ')} FROM ${table}`);
  for (const r of rows) {
    const tr = transformRow ? transformRow(r) : r;
    const keys = Object.keys(tr);
    const values = keys.map(k => tr[k]);
    const params = keys.map((_,i) => `$${i+1}`).join(',');
    const sql = `INSERT INTO ${table}(${keys.join(',')}) VALUES(${params})`;
    await pool.query(sql, values).catch(e => {
      console.warn('Insert failed for', table, e.message);
    });
  }
}

(async ()=>{
  try{
    // ensure target tables exist by importing and running backend init from db.js
    const dbInit = require('./db');
    if (dbInit && dbInit.init) {
      console.log('Initializing Postgres schema...');
      await dbInit.init();
    }

    // copy products
    await copyTable('products', ['id','name','description','price','sku','image','created_at'], (r)=>({
      id: r.id,
      name: r.name,
      description: r.description,
      price: r.price,
      sku: r.sku,
      image: r.image || null,
      created_at: r.created_at || null
    }));

    // copy users
    await copyTable('users', ['id','email','password_hash','role','created_at'], (r)=>({
      id: r.id,
      email: r.email,
      password_hash: r.password_hash,
      role: r.role || 'client',
      created_at: r.created_at || null
    }));

    // copy admins
    await copyTable('admins', ['id','email','password_hash','created_at'], (r)=>({
      id: r.id,
      email: r.email,
      password_hash: r.password_hash,
      created_at: r.created_at || null
    }));

    // copy carts (items stored as JSON text in sqlite; convert to jsonb)
    await copyTable('carts', ['id','user_id','items','updated_at'], (r)=>({
      id: r.id,
      user_id: r.user_id,
      items: r.items ? JSON.parse(r.items) : null,
      updated_at: r.updated_at || null
    }));

    // copy orders (items as JSON text)
    await copyTable('orders', ['id','user_id','items','total','status','uid','delivery_charge','address','city','district','division','postal_code','payment_method','payment_status','delivery_zone','created_at'], (r)=>({
      id: r.id,
      user_id: r.user_id,
      items: r.items ? JSON.parse(r.items) : null,
      total: r.total || 0,
      status: r.status || 'pending',
      uid: r.uid || null,
      delivery_charge: r.delivery_charge || 0,
      address: r.address || null,
      city: r.city || null,
      district: r.district || null,
      division: r.division || null,
      postal_code: r.postal_code || null,
      payment_method: r.payment_method || 'cod',
      payment_status: r.payment_status || null,
      delivery_zone: r.delivery_zone || null,
      created_at: r.created_at || null
    }));

    console.log('Migration complete');
    process.exit(0);
  }catch(e){
    console.error('Migration failed', e);
    process.exit(1);
  }finally{
    sqlite.close();
    await pool.end();
  }
})();
