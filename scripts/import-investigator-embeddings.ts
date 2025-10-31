import pg from 'pg';
import fs from 'fs';
import { parse } from 'csv-parse/sync';

const { Pool } = pg;

const externalDb = new Pool({
  connectionString: process.env.EXTERNAL_DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function main() {
  console.log("Importing investigator event embeddings...");
  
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
  let errors = 0;

  for (const record of records) {
    try {
      const embeddingArray = JSON.parse(record.embedding);
      const embeddingVector = `[${embeddingArray.join(',')}]`;

      await externalDb.query(`
        INSERT INTO investigator_event_embeddings (event_id, embedding)
        VALUES ($1, $2::vector)
        ON CONFLICT (event_id) DO UPDATE SET
          embedding = EXCLUDED.embedding
      `, [record.event_id, embeddingVector]);
      imported++;
      
      if (imported % 500 === 0) {
        console.log(`Progress: ${imported}/${records.length}`);
      }
    } catch (err: any) {
      errors++;
      if (errors < 5) {
        console.error(`Error importing event ${record.event_id}:`, err.message);
      }
    }
  }

  console.log(`\n✓ Imported ${imported} investigator event embeddings`);
  if (errors > 0) {
    console.log(`✗ Failed to import ${errors} records`);
  }

  await externalDb.end();
}

main();
