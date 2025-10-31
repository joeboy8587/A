import pg from 'pg';
import fs from 'fs';
import { parse } from 'csv-parse/sync';

const { Pool } = pg;

const externalDb = new Pool({
  connectionString: process.env.EXTERNAL_DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// Create tables for embeddings
async function createTables() {
  console.log("Creating embedding tables...");
  
  // 1. Flight tracking embeddings with full metadata
  await externalDb.query(`
    CREATE TABLE IF NOT EXISTS flight_tracking_embeddings (
      id TEXT PRIMARY KEY,
      icao_code TEXT,
      callsign TEXT,
      registration TEXT,
      altitude FLOAT,
      speed FLOAT,
      latitude FLOAT,
      longitude FLOAT,
      heading FLOAT,
      vertical_rate FLOAT,
      on_ground BOOLEAN,
      threat_score INTEGER,
      flagged BOOLEAN,
      detection_timestamp TIMESTAMPTZ,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      icao24 TEXT,
      flagged_reasons TEXT[],
      tier_level INTEGER,
      session_id TEXT,
      embedding vector(384)
    );
    CREATE INDEX IF NOT EXISTS idx_flight_embeddings_detection 
      ON flight_tracking_embeddings(detection_timestamp);
    CREATE INDEX IF NOT EXISTS idx_flight_embeddings_registration 
      ON flight_tracking_embeddings(registration);
  `);
  console.log("✓ Created flight_tracking_embeddings table");

  // 2. Biometric embeddings (row-based)
  await externalDb.query(`
    CREATE TABLE IF NOT EXISTS biometric_row_embeddings (
      row_index INTEGER PRIMARY KEY,
      embedding vector(384),
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);
  console.log("✓ Created biometric_row_embeddings table");

  // 3. Biometric-flight correlation embeddings
  await externalDb.query(`
    CREATE TABLE IF NOT EXISTS biometric_flight_correlation_embeddings (
      row_index INTEGER PRIMARY KEY,
      embedding vector(384),
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);
  console.log("✓ Created biometric_flight_correlation_embeddings table");

  // 4. Pulse logs embeddings
  await externalDb.query(`
    CREATE TABLE IF NOT EXISTS pulse_logs_embeddings (
      row_index INTEGER PRIMARY KEY,
      embedding vector(384),
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);
  console.log("✓ Created pulse_logs_embeddings table");

  // 5. Investigator event embeddings (384-dim)
  await externalDb.query(`
    CREATE TABLE IF NOT EXISTS investigator_event_embeddings (
      event_id TEXT PRIMARY KEY,
      embedding vector(384),
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_investigator_event 
      ON investigator_event_embeddings(event_id);
  `);
  console.log("✓ Created investigator_event_embeddings table");
}

// Import flight tracking embeddings
async function importFlightEmbeddings() {
  console.log("\nImporting flight tracking embeddings...");
  
  const files = [
    'attached_assets/embeddings_chunk_0_1761894712729.csv',
    'attached_assets/embeddings_chunk_24_1761894712772.csv'
  ];

  let totalImported = 0;

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf-8');
    const records = parse(content, {
      columns: true,
      skip_empty_lines: true
    });

    console.log(`Processing ${file}: ${records.length} records`);

    for (const record of records) {
      // Extract embedding dimensions (embedding_0 to embedding_383)
      const embeddingValues: number[] = [];
      for (let i = 0; i < 384; i++) {
        const value = parseFloat(record[`embedding_${i}`]);
        embeddingValues.push(isNaN(value) ? 0 : value);
      }

      const embeddingVector = `[${embeddingValues.join(',')}]`;

      try {
        await externalDb.query(`
          INSERT INTO flight_tracking_embeddings (
            id, icao_code, callsign, registration, altitude, speed,
            latitude, longitude, heading, vertical_rate, on_ground,
            threat_score, flagged, detection_timestamp, created_at,
            icao24, flagged_reasons, tier_level, session_id, embedding
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15,
            $16, $17, $18, $19, $20::vector
          ) ON CONFLICT (id) DO UPDATE SET
            embedding = EXCLUDED.embedding,
            detection_timestamp = EXCLUDED.detection_timestamp
        `, [
          record.id,
          record.icao_code || null,
          record.callsign || null,
          record.registration || null,
          record.altitude ? parseFloat(record.altitude) : null,
          record.speed ? parseFloat(record.speed) : null,
          record.latitude ? parseFloat(record.latitude) : null,
          record.longitude ? parseFloat(record.longitude) : null,
          record.heading ? parseFloat(record.heading) : null,
          record.vertical_rate ? parseFloat(record.vertical_rate) : null,
          record.on_ground === 'True' || record.on_ground === 'true',
          record.threat_score ? parseInt(record.threat_score) : 0,
          record.flagged === 'True' || record.flagged === 'true',
          record.detection_timestamp,
          record.created_at,
          record.icao24 || null,
          record.flagged_reasons ? record.flagged_reasons.split(',') : [],
          record.tier_level ? parseInt(record.tier_level) : null,
          record.session_id || null,
          embeddingVector
        ]);
        totalImported++;
      } catch (err: any) {
        console.error(`Error importing flight record ${record.id}:`, err.message);
      }
    }
  }

  console.log(`✓ Imported ${totalImported} flight tracking embeddings`);
}

// Import 384-dimension row-based embeddings
async function import384DimEmbeddings(
  csvPath: string,
  tableName: string,
  label: string
) {
  console.log(`\nImporting ${label}...`);
  
  const content = fs.readFileSync(csvPath, 'utf-8');
  const records = parse(content, {
    columns: true,
    skip_empty_lines: true
  });

  console.log(`Processing ${records.length} records`);
  let imported = 0;

  for (const record of records) {
    const embeddingValues: number[] = [];
    
    // Columns are numbered 0-383
    for (let i = 0; i < 384; i++) {
      const value = parseFloat(record[i.toString()]);
      embeddingValues.push(isNaN(value) ? 0 : value);
    }

    const embeddingVector = `[${embeddingValues.join(',')}]`;

    try {
      await externalDb.query(`
        INSERT INTO ${tableName} (row_index, embedding)
        VALUES ($1, $2::vector)
        ON CONFLICT (row_index) DO UPDATE SET
          embedding = EXCLUDED.embedding
      `, [parseInt(record.row_index), embeddingVector]);
      imported++;
    } catch (err: any) {
      console.error(`Error importing row ${record.row_index}:`, err.message);
    }
  }

  console.log(`✓ Imported ${imported} ${label}`);
}

// Import investigator embeddings (JSON format)
async function importInvestigatorEmbeddings() {
  console.log("\nImporting investigator event embeddings...");
  
  const content = fs.readFileSync(
    'attached_assets/investigator_embeddings_5000_1761894712889.csv',
    'utf-8'
  );
  
  const records = parse(content, {
    columns: true,
    skip_empty_lines: true
  });

  console.log(`Processing ${records.length} records`);
  let imported = 0;

  for (const record of records) {
    try {
      // Parse JSON array from embedding column
      const embeddingArray = JSON.parse(record.embedding);
      const embeddingVector = `[${embeddingArray.join(',')}]`;

      await externalDb.query(`
        INSERT INTO investigator_event_embeddings (event_id, embedding)
        VALUES ($1, $2::vector)
        ON CONFLICT (event_id) DO UPDATE SET
          embedding = EXCLUDED.embedding
      `, [record.event_id, embeddingVector]);
      imported++;
    } catch (err: any) {
      console.error(`Error importing event ${record.event_id}:`, err.message);
    }
  }

  console.log(`✓ Imported ${imported} investigator event embeddings`);
}

// Main import function
async function main() {
  try {
    console.log("=== EMBEDDING IMPORT STARTED ===\n");

    // Create all tables
    await createTables();

    // Import all datasets
    await importFlightEmbeddings();
    
    await import384DimEmbeddings(
      'attached_assets/biometric_embeddings_384d_1761894712842.csv',
      'biometric_row_embeddings',
      'biometric embeddings'
    );

    await import384DimEmbeddings(
      'attached_assets/biometric_flight_correlations_rows_embeddings_384d_1761894712809.csv',
      'biometric_flight_correlation_embeddings',
      'biometric-flight correlation embeddings'
    );

    await import384DimEmbeddings(
      'attached_assets/pulse_logs_row_embeddings_384d_1761894712785.csv',
      'pulse_logs_embeddings',
      'pulse log embeddings'
    );

    await importInvestigatorEmbeddings();

    console.log("\n=== IMPORT COMPLETED SUCCESSFULLY ===");
    
    // Show summary
    const summary = await externalDb.query(`
      SELECT 
        'flight_tracking_embeddings' as table_name,
        COUNT(*) as count
      FROM flight_tracking_embeddings
      UNION ALL
      SELECT 'biometric_row_embeddings', COUNT(*) FROM biometric_row_embeddings
      UNION ALL
      SELECT 'biometric_flight_correlation_embeddings', COUNT(*) 
        FROM biometric_flight_correlation_embeddings
      UNION ALL
      SELECT 'pulse_logs_embeddings', COUNT(*) FROM pulse_logs_embeddings
      UNION ALL
      SELECT 'investigator_event_embeddings', COUNT(*) FROM investigator_event_embeddings
      ORDER BY table_name
    `);

    console.log("\n=== IMPORT SUMMARY ===");
    summary.rows.forEach(row => {
      console.log(`${row.table_name}: ${row.count} records`);
    });

  } catch (error) {
    console.error("Import failed:", error);
    process.exit(1);
  } finally {
    await externalDb.end();
  }
}

main();
