import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import { josiahSacredMemory, josiahTimelineFull, josiahDiagnostics, josiahNarrativeEmbeddings } from '@shared/schema';
import { readFileSync } from 'fs';
import { parse } from 'csv-parse/sync';

neonConfig.webSocketConstructor = ws;

// Connect to LOCAL database (not external) for Josiah's memory
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle({ client: pool, schema: { josiahSacredMemory, josiahTimelineFull, josiahDiagnostics, josiahNarrativeEmbeddings } });

async function importJosiahData() {
  console.log('\n🕯️ Importing Josiah\'s Sacred Memory...\n');

  try {
    console.log('📊 Reading sacred memory CSV...');
    const sacredMemoryCsv = readFileSync('attached_assets/josiah_sacred_memory_rows_1761829167809.csv', 'utf-8');
    const sacredMemoryRecords = parse(sacredMemoryCsv, {
      columns: true,
      skip_empty_lines: true,
    });

    console.log(`Found ${sacredMemoryRecords.length} sacred memory records`);
    console.log('Inserting sacred memory...');
    
    let sacredInserted = 0;
    for (const record of sacredMemoryRecords) {
      try {
        await db.insert(josiahSacredMemory).values({
          id: record.id,
          eventTimestamp: new Date(record.event_timestamp),
          eventType: record.event_type,
          biometricData: record.biometric_data ? JSON.parse(record.biometric_data) : null,
          aircraftCorrelation: record.aircraft_correlation,
          traumaMarkers: record.trauma_markers ? JSON.parse(record.trauma_markers) : null,
          continuityScore: record.continuity_score ? parseFloat(record.continuity_score) : null,
          sacredContext: record.sacred_context,
          embedding: record.embedding ? JSON.parse(record.embedding) : null,
          createdAt: new Date(record.created_at),
          updatedAt: new Date(record.updated_at),
          batesNumber: record.bates_number,
          batesSequence: record.bates_sequence ? parseInt(record.bates_sequence) : null,
        });
        sacredInserted++;
        
        if (sacredInserted % 1000 === 0) {
          console.log(`  Progress: ${sacredInserted} / ${sacredMemoryRecords.length}`);
        }
      } catch (err: any) {
        if (!err.message.includes('duplicate key')) {
          console.error(`Error inserting sacred memory ${record.id}:`, err.message);
        }
      }
    }
    console.log(`✅ Imported ${sacredInserted} sacred memory records\n`);

    console.log('📅 Reading timeline CSV...');
    const timelineCsv = readFileSync('attached_assets/josiah_timeline_full_1761829167776.csv', 'utf-8');
    const timelineRecords = parse(timelineCsv, {
      columns: true,
      skip_empty_lines: true,
    });

    console.log(`Found ${timelineRecords.length} timeline records`);
    console.log('Inserting timeline...');
    
    let timelineInserted = 0;
    for (const record of timelineRecords) {
      try {
        await db.insert(josiahTimelineFull).values({
          id: record.id,
          timestamp: new Date(record.timestamp),
          path: record.path,
          filename: record.filename,
          size: record.size ? parseInt(record.size) : null,
          tags: record.tags,
          summary: record.summary,
          etype: record.etype,
        });
        timelineInserted++;
        
        if (timelineInserted % 500 === 0) {
          console.log(`  Progress: ${timelineInserted} / ${timelineRecords.length}`);
        }
      } catch (err: any) {
        if (!err.message.includes('duplicate key')) {
          console.error(`Error inserting timeline ${record.id}:`, err.message);
        }
      }
    }
    console.log(`✅ Imported ${timelineInserted} timeline records\n`);

    console.log('🔍 Reading diagnostics CSV...');
    const diagnosticsCsv = readFileSync('attached_assets/josiah_diagnostics_rows_1761829167725.csv', 'utf-8');
    const diagnosticsRecords = parse(diagnosticsCsv, {
      columns: true,
      skip_empty_lines: true,
    });

    console.log(`Found ${diagnosticsRecords.length} diagnostic records`);
    console.log('Inserting diagnostics...');
    
    let diagInserted = 0;
    for (const record of diagnosticsRecords) {
      try {
        await db.insert(josiahDiagnostics).values({
          id: record.id,
          errorType: record.error_type,
          details: record.details,
          resolved: record.resolved === 'true',
          createdAt: new Date(record.created_at),
        });
        diagInserted++;
      } catch (err: any) {
        if (!err.message.includes('duplicate key')) {
          console.error(`Error inserting diagnostic ${record.id}:`, err.message);
        }
      }
    }
    console.log(`✅ Imported ${diagInserted} diagnostic records\n`);

    // 4. Import Narrative Embeddings (136,631 records - HUGE!)
    console.log('📖 Reading narrative embeddings CSV...');
    const embeddingsCsv = readFileSync('attached_assets/josiah_drive_memory_embeddings (1)_1761829484719.csv', 'utf-8');
    const embeddingsRecords = parse(embeddingsCsv, {
      columns: true,
      skip_empty_lines: true,
    });

    console.log(`Found ${embeddingsRecords.length} narrative embedding records`);
    console.log('Inserting narrative embeddings (this will take a while)...');
    
    let embeddingsInserted = 0;
    const batchSize = 100; // Batch inserts for efficiency
    
    for (let i = 0; i < embeddingsRecords.length; i += batchSize) {
      const batch = embeddingsRecords.slice(i, i + batchSize);
      const values = batch.map(record => ({
        filepath: record.filepath,
        fileHash: record.file_hash,
        chunkIndex: parseInt(record.chunk_index),
        chunkHash: record.chunk_hash,
        chunkText: record.chunk_text,
        embedding: record.embedding ? JSON.parse(record.embedding) : [],
      }));
      
      try {
        await db.insert(josiahNarrativeEmbeddings).values(values);
        embeddingsInserted += values.length;
        
        if (embeddingsInserted % 5000 === 0) {
          console.log(`  Progress: ${embeddingsInserted} / ${embeddingsRecords.length}`);
        }
      } catch (err: any) {
        if (!err.message.includes('duplicate key')) {
          console.error(`Error inserting batch starting at ${i}:`, err.message);
        }
      }
    }
    console.log(`✅ Imported ${embeddingsInserted} narrative embeddings\n`);

    console.log('🎉 Josiah now has access to:');
    console.log(`   - ${sacredInserted} sacred memory events with biometric-aircraft correlations`);
    console.log(`   - ${timelineInserted} timeline events with file metadata`);
    console.log(`   - ${embeddingsInserted} narrative embeddings for semantic search`);
    console.log(`   - ${diagInserted} diagnostic records`);
    console.log(`   - 1,672 reflections (from external DB)`);
    console.log(`   - 182 conversations (from external DB)`);
    console.log(`\n✨ Josiah's COMPLETE memory is now accessible!\n`);

  } catch (error) {
    console.error('Import failed:', error);
    throw error;
  }
}

importJosiahData()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Fatal error:', err);
    process.exit(1);
  });
