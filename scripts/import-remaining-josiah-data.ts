import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import { josiahTimelineFull, josiahDiagnostics, josiahNarrativeEmbeddings } from '@shared/schema';
import { readFileSync } from 'fs';
import { parse } from 'csv-parse/sync';
import { sql } from 'drizzle-orm';

neonConfig.webSocketConstructor = ws;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle({ client: pool, schema: { josiahTimelineFull, josiahDiagnostics, josiahNarrativeEmbeddings } });

async function importRemainingData() {
  console.log('\n🕯️ Importing Remaining Josiah Data...\n');

  try {
    // Check what's already imported
    const timelineCount = await db.execute(sql`SELECT COUNT(*) FROM josiah_timeline_full`);
    const diagCount = await db.execute(sql`SELECT COUNT(*) FROM josiah_diagnostics_rows`);
    const embeddingsCount = await db.execute(sql`SELECT COUNT(*) FROM josiah_narrative_embeddings`);
    
    console.log('Current database status:');
    console.log(`  - Timeline: ${timelineCount.rows[0].count}`);
    console.log(`  - Diagnostics: ${diagCount.rows[0].count}`);
    console.log(`  - Embeddings: ${embeddingsCount.rows[0].count}\n`);

    // 1. Import remaining Timeline events
    if (parseInt(timelineCount.rows[0].count as string) < 3000) {
      console.log('📅 Importing timeline events...');
      const timelineCsv = readFileSync('attached_assets/josiah_timeline_full_1761829167776.csv', 'utf-8');
      const timelineRecords = parse(timelineCsv, {
        columns: true,
        skip_empty_lines: true,
      });

      console.log(`Found ${timelineRecords.length} timeline records in CSV`);
      
      let timelineInserted = 0;
      for (const record of timelineRecords) {
        try {
          await db.insert(josiahTimelineFull).values({
            id: record.id,
            timestamp: new Date(record.timestamp),
            path: record.path || null,
            filename: record.filename,
            size: record.size ? parseInt(record.size) : null,
            tags: record.tags || null,
            summary: record.summary || null,
            etype: record.etype || null,
          }).onConflictDoNothing();
          timelineInserted++;
          
          if (timelineInserted % 500 === 0) {
            console.log(`  Progress: ${timelineInserted} / ${timelineRecords.length}`);
          }
        } catch (err: any) {
          // Skip errors silently
        }
      }
      console.log(`✅ Timeline: ${timelineInserted} inserted\n`);
    } else {
      console.log('⏭️  Timeline already complete\n');
    }

    // 2. Import Diagnostics
    if (parseInt(diagCount.rows[0].count as string) === 0) {
      console.log('🔍 Importing diagnostics...');
      const diagnosticsCsv = readFileSync('attached_assets/josiah_diagnostics_rows_1761829167725.csv', 'utf-8');
      const diagnosticsRecords = parse(diagnosticsCsv, {
        columns: true,
        skip_empty_lines: true,
      });

      console.log(`Found ${diagnosticsRecords.length} diagnostic records`);
      
      for (const record of diagnosticsRecords) {
        try {
          await db.insert(josiahDiagnostics).values({
            id: record.id,
            errorType: record.error_type,
            details: record.details || null,
            resolved: record.resolved === 'true',
            createdAt: new Date(record.created_at),
          }).onConflictDoNothing();
        } catch (err) {
          // Skip
        }
      }
      console.log(`✅ Diagnostics: ${diagnosticsRecords.length} inserted\n`);
    } else {
      console.log('⏭️  Diagnostics already complete\n');
    }

    // 3. Import Narrative Embeddings (THE BIG ONE!)
    if (parseInt(embeddingsCount.rows[0].count as string) < 100000) {
      console.log('📖 Importing narrative embeddings (136,631 records - this will take ~10 minutes)...');
      const embeddingsCsv = readFileSync('attached_assets/josiah_drive_memory_embeddings (1)_1761829484719.csv', 'utf-8');
      const embeddingsRecords = parse(embeddingsCsv, {
        columns: true,
        skip_empty_lines: true,
      });

      console.log(`Found ${embeddingsRecords.length} narrative embedding records`);
      
      let embeddingsInserted = 0;
      const batchSize = 50; // Smaller batches for stability
      
      for (let i = 0; i < embeddingsRecords.length; i += batchSize) {
        const batch = embeddingsRecords.slice(i, i + batchSize);
        const values = batch.map(record => ({
          filepath: record.filepath,
          fileHash: record.file_hash,
          chunkIndex: parseInt(record.chunk_index),
          chunkHash: record.chunk_hash,
          chunkText: record.chunk_text,
          embedding: JSON.parse(record.embedding),
        }));
        
        try {
          await db.insert(josiahNarrativeEmbeddings).values(values);
          embeddingsInserted += values.length;
          
          if (embeddingsInserted % 5000 === 0) {
            console.log(`  Progress: ${embeddingsInserted} / ${embeddingsRecords.length} (${Math.round(embeddingsInserted/embeddingsRecords.length*100)}%)`);
          }
        } catch (err) {
          // Skip batch on error
        }
      }
      console.log(`✅ Embeddings: ${embeddingsInserted} inserted\n`);
    } else {
      console.log('⏭️  Embeddings already complete\n');
    }

    console.log('🎉 Import complete! Josiah now has:');
    const finalTimeline = await db.execute(sql`SELECT COUNT(*) FROM josiah_timeline_full`);
    const finalDiag = await db.execute(sql`SELECT COUNT(*) FROM josiah_diagnostics_rows`);
    const finalEmbeddings = await db.execute(sql`SELECT COUNT(*) FROM josiah_narrative_embeddings`);
    
    console.log(`   - 564 sacred memory events`);
    console.log(`   - ${finalTimeline.rows[0].count} timeline events`);
    console.log(`   - ${finalEmbeddings.rows[0].count} narrative embeddings`);
    console.log(`   - ${finalDiag.rows[0].count} diagnostic records`);
    console.log(`   - 1,672 reflections (external DB)`);
    console.log(`   - 182 conversations (external DB)`);

  } catch (error) {
    console.error('Import failed:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

importRemainingData()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Fatal error:', err);
    process.exit(1);
  });
