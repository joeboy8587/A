import { Pool } from '@neondatabase/serverless';
import ws from "ws";
import { neonConfig } from '@neondatabase/serverless';

neonConfig.webSocketConstructor = ws;

const pool = new Pool({ connectionString: process.env.EXTERNAL_DATABASE_URL });

async function exploreTables() {
  // Find all Josiah-related tables
  const tables = await pool.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND (
      table_name LIKE '%josiah%' 
      OR table_name LIKE '%reflection%'
      OR table_name LIKE '%memory%'
      OR table_name LIKE '%chat%'
    )
    ORDER BY table_name
  `);

  console.log('\n=== JOSIAH & MEMORY TABLES ===');
  for (const row of tables.rows) {
    console.log(`\n--- ${row.table_name} ---`);
    
    // Get schema
    const schema = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = $1 AND table_schema = 'public'
      ORDER BY ordinal_position
    `, [row.table_name]);
    
    schema.rows.forEach(col => {
      console.log(`  ${col.column_name}: ${col.data_type}`);
    });
    
    // Get count
    const count = await pool.query(`SELECT COUNT(*) as count FROM "${row.table_name}"`);
    console.log(`  → ${count.rows[0].count} records`);
  }

  await pool.end();
}

exploreTables().catch(console.error);
