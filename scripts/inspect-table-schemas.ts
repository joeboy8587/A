import { Pool } from '@neondatabase/serverless';
import ws from "ws";
import { neonConfig } from '@neondatabase/serverless';

neonConfig.webSocketConstructor = ws;

const pool = new Pool({ connectionString: process.env.EXTERNAL_DATABASE_URL });

async function inspectTableSchemas() {
  const tables = [
    'biometric_evidence',
    'flight_tracking_evidence',
    'discovered_patterns_rows',
    'legal_rico_patterns_rows',
    'case_chronology_rows',
    'correlation_events'
  ];

  for (const tableName of tables) {
    console.log(`\n=== ${tableName.toUpperCase()} ===`);
    try {
      const result = await pool.query(`
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns
        WHERE table_name = $1 AND table_schema = 'public'
        ORDER BY ordinal_position
      `, [tableName]);

      result.rows.forEach(col => {
        console.log(`  ${col.column_name}: ${col.data_type} ${col.is_nullable === 'NO' ? '(required)' : ''}`);
      });

      // Show sample row
      const sample = await pool.query(`SELECT * FROM "${tableName}" LIMIT 1`);
      if (sample.rows.length > 0) {
        console.log('\nSample data:');
        console.log(JSON.stringify(sample.rows[0], null, 2));
      }
    } catch (err) {
      console.error(`Error inspecting ${tableName}:`, err);
    }
  }

  await pool.end();
}

inspectTableSchemas();
