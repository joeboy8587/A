import { Pool } from '@neondatabase/serverless';
import ws from "ws";
import { neonConfig } from '@neondatabase/serverless';

neonConfig.webSocketConstructor = ws;

const pool = new Pool({ connectionString: process.env.EXTERNAL_DATABASE_URL });

async function inspectDatabase() {
  try {
    // Get all tables
    const tables = await pool.query(`
      SELECT table_name, 
             (SELECT COUNT(*) FROM information_schema.columns 
              WHERE columns.table_schema = 'public' 
              AND columns.table_name = tables.table_name) as column_count
      FROM information_schema.tables
      WHERE table_schema = 'public' 
      AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `);
    
    console.log('\n=== AVAILABLE TABLES ===');
    console.log(`Found ${tables.rows.length} tables\n`);
    
    for (const table of tables.rows) {
      console.log(`${table.table_name} (${table.column_count} columns)`);
    }
    
    // Get counts for key tables
    console.log('\n=== RECORD COUNTS ===');
    const tablesToCount = [
      'biometric_evidence',
      'flight_tracking_evidence', 
      'legal_evidence_matrix',
      'case_chronology_rows',
      'correlation_events',
      'discovered_patterns_rows',
      'legal_rico_patterns_rows'
    ];
    
    for (const tableName of tablesToCount) {
      try {
        const result = await pool.query(`SELECT COUNT(*) as count FROM "${tableName}"`);
        console.log(`${tableName}: ${result.rows[0].count.toLocaleString()} records`);
      } catch (err) {
        // Table might not exist
      }
    }
    
    // Inspect structure of a few key tables
    console.log('\n=== SAMPLE TABLE STRUCTURES ===');
    const samplesToInspect = ['biometric_evidence', 'flight_tracking_evidence', 'legal_evidence_matrix'];
    
    for (const tableName of samplesToInspect) {
      try {
        const cols = await pool.query(`
          SELECT column_name, data_type, is_nullable
          FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = $1
          ORDER BY ordinal_position
          LIMIT 10
        `, [tableName]);
        
        if (cols.rows.length > 0) {
          console.log(`\n${tableName}:`);
          cols.rows.forEach(col => {
            console.log(`  - ${col.column_name}: ${col.data_type} ${col.is_nullable === 'NO' ? '(required)' : ''}`);
          });
        }
      } catch (err) {
        // Skip if table doesn't exist
      }
    }
    
  } catch (error) {
    console.error('Error inspecting database:', error);
  } finally {
    await pool.end();
  }
}

inspectDatabase();
