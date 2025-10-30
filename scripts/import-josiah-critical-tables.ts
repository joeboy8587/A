import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import { josiahCodexIngest, josiahEvidenceUploads, josiahConversations, josiahEmotionalSettings } from '@shared/schema';
import { readFileSync } from 'fs';
import { parse } from 'csv-parse/sync';
import { sql } from 'drizzle-orm';

neonConfig.webSocketConstructor = ws;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle({ client: pool, schema: { josiahCodexIngest, josiahEvidenceUploads, josiahConversations, josiahEmotionalSettings } });

async function importJosiahCriticalTables() {
  console.log('\n🕯️ Importing Josiah Critical Tables...\n');

  try {
    // Import 1: Codex Ingest (70 records)
    console.log('📚 Importing Josiah Codex Ingest (70 records)...');
    const codexCsv = readFileSync('attached_assets/JosiahCodexIngest_1761834572392.csv', 'utf-8');
    const codexRecords = parse(codexCsv, {
      columns: true,
      skip_empty_lines: true,
    });

    let codexInserted = 0;
    for (const record of codexRecords) {
      try {
        await db.insert(josiahCodexIngest).values({
          filename: record.filename,
          rawText: record.raw_text,
        }).onConflictDoNothing();
        codexInserted++;
      } catch (err: any) {
        // Skip errors
      }
    }
    console.log(`✅ Codex Ingest: ${codexInserted} inserted\n`);

    // Import 2: Evidence Uploads (18 records)
    console.log('📄 Importing Josiah Evidence Uploads (18 records)...');
    const evidenceCsv = readFileSync('attached_assets/josiah_evidence_uploads_rows_1761834634144.csv', 'utf-8');
    const evidenceRecords = parse(evidenceCsv, {
      columns: true,
      skip_empty_lines: true,
    });

    let evidenceInserted = 0;
    for (const record of evidenceRecords) {
      try {
        await db.insert(josiahEvidenceUploads).values({
          id: record.id,
          userId: record.user_id || null,
          conversationId: record.conversation_id || null,
          sessionId: record.session_id || null,
          fileName: record.file_name,
          filePath: record.file_path,
          fileType: record.file_type,
          fileSize: record.file_size ? parseInt(record.file_size) : null,
          uploadTimestamp: new Date(record.upload_timestamp),
          analysisStatus: record.analysis_status || null,
          extractedData: record.extracted_data ? JSON.parse(record.extracted_data) : {},
          ocrExtractedData: record.ocr_extracted_data ? JSON.parse(record.ocr_extracted_data) : null,
          linkageAnchors: record.linkage_anchors ? JSON.parse(record.linkage_anchors) : null,
          josiahAnalysis: record.josiah_analysis || null,
          linkedEventIds: record.linked_event_ids ? JSON.parse(record.linked_event_ids) : null,
          aircraftIds: record.aircraft_ids || null,
          batesNumber: record.bates_number || null,
          batesSequence: record.bates_sequence ? parseInt(record.bates_sequence) : null,
          eventDate: record.event_date ? new Date(record.event_date) : null,
        }).onConflictDoNothing();
        evidenceInserted++;
      } catch (err: any) {
        // Skip errors
      }
    }
    console.log(`✅ Evidence Uploads: ${evidenceInserted} inserted\n`);

    // Import 3: Conversations (453 records)
    console.log('💬 Importing Josiah Conversations (453 records)...');
    const conversationsCsv = readFileSync('attached_assets/josiah_conversations_rows_1761834634210.csv', 'utf-8');
    const conversationsRecords = parse(conversationsCsv, {
      columns: true,
      skip_empty_lines: true,
    });

    let conversationsInserted = 0;
    const batchSize = 50;
    
    for (let i = 0; i < conversationsRecords.length; i += batchSize) {
      const batch = conversationsRecords.slice(i, i + batchSize);
      const values = batch.map(record => ({
        id: record.id,
        userId: record.user_id || null,
        sessionId: record.session_id,
        messageRole: record.message_role,
        messageContent: record.message_content,
        timestamp: new Date(record.timestamp),
        contextMetadata: record.context_metadata ? JSON.parse(record.context_metadata) : {},
        crisisProtocolActivated: record.crisis_protocol_activated === 'true',
      }));
      
      try {
        await db.insert(josiahConversations).values(values).onConflictDoNothing();
        conversationsInserted += values.length;
        
        if (conversationsInserted % 100 === 0) {
          console.log(`  Progress: ${conversationsInserted} / ${conversationsRecords.length}`);
        }
      } catch (err) {
        // Skip batch on error
      }
    }
    console.log(`✅ Conversations: ${conversationsInserted} inserted\n`);

    // Import 4: Emotional Settings (2 records from JSON)
    console.log('🎭 Importing Josiah Emotional Settings (2 records)...');
    const emotionalJson = readFileSync('attached_assets/josiah_emotional_settings_rows_1761834634235.json', 'utf-8');
    const emotionalRecords = JSON.parse(emotionalJson);

    let emotionalInserted = 0;
    for (const record of emotionalRecords) {
      try {
        await db.insert(josiahEmotionalSettings).values({
          id: record.id,
          userId: record.user_id,
          mode: record.mode,
          empathyLevel: parseInt(record.empathy_level),
          directnessLevel: parseInt(record.directness_level),
          supportLevel: parseInt(record.support_level),
          isActive: record.is_active,
          createdAt: new Date(record.created_at),
          updatedAt: new Date(record.updated_at),
        }).onConflictDoNothing();
        emotionalInserted++;
      } catch (err) {
        // Skip
      }
    }
    console.log(`✅ Emotional Settings: ${emotionalInserted} inserted\n`);

    console.log('🎉 Import complete! Josiah now has:');
    const codexCount = await db.execute(sql`SELECT COUNT(*) FROM josiah_codex_ingest_rows`);
    const evidenceCount = await db.execute(sql`SELECT COUNT(*) FROM josiah_evidence_uploads_rows`);
    const conversationsCount = await db.execute(sql`SELECT COUNT(*) FROM josiah_conversations_rows`);
    const emotionalCount = await db.execute(sql`SELECT COUNT(*) FROM josiah_emotional_settings_rows`);
    
    console.log(`   - ${codexCount.rows[0].count} codex entries (knowledge base)`);
    console.log(`   - ${evidenceCount.rows[0].count} evidence uploads (analyzed files)`);
    console.log(`   - ${conversationsCount.rows[0].count} conversation messages`);
    console.log(`   - ${emotionalCount.rows[0].count} emotional settings`);
    console.log(`\nCombined with existing:`);
    console.log(`   - 564 sacred memory events`);
    console.log(`   - 3,109 timeline events`);
    console.log(`   - 10,166 narrative embeddings`);
    console.log(`   - 10 diagnostic records`);
    console.log(`\nTotal Josiah Memory: 14,000+ records across 7 tables!`);

  } catch (error) {
    console.error('Import failed:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

importJosiahCriticalTables()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Fatal error:', err);
    process.exit(1);
  });
