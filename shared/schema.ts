import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, jsonb, real, boolean, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Note: This schema maps to the EXISTING external Neon database tables
// We're reading from tables that already exist with 300,000+ records

export const evidenceRecords = pgTable("evidence_records", {
  id: varchar("id").primaryKey(),
  recordType: text("record_type").notNull(),
  timestamp: timestamp("timestamp").notNull(),
  source: text("source"),
  metadata: jsonb("metadata"),
  legalStrength: text("legal_strength"),
  actionability: text("actionability"),
  category: text("category"),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const analysisResults = pgTable("analysis_results", {
  id: varchar("id").primaryKey(),
  recordId: varchar("record_id").references(() => evidenceRecords.id),
  analysisType: text("analysis_type").notNull(),
  confidence: real("confidence"),
  findings: jsonb("findings"),
  legalImplications: jsonb("legal_implications"),
  strengthIndicator: integer("strength_indicator"),
  provable: boolean("provable"),
  analyzedAt: timestamp("analyzed_at").defaultNow(),
});

export const searchQueries = pgTable("search_queries", {
  id: varchar("id").primaryKey(),
  query: text("query").notNull(),
  filters: jsonb("filters"),
  resultCount: integer("result_count"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Evidence linking system - stores metadata about uploaded files and external URLs
export const evidenceAssets = pgTable("evidence_assets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  assetType: text("asset_type").notNull(), // "pdf", "radar_screenshot", "biometric_screenshot"
  fileName: text("file_name").notNull(),
  fileSize: integer("file_size"), // in bytes
  mimeType: text("mime_type"),
  storageLocation: text("storage_location").notNull(), // file path or URL
  capturedAt: timestamp("captured_at"), // when the screenshot/document was created
  uploadedAt: timestamp("uploaded_at").defaultNow(),
  fileHash: text("file_hash"), // for deduplication
  metadata: jsonb("metadata"), // additional info like resolution, page count, etc.
});

// Evidence collections - groups of linked evidence (incident-level)
export const evidenceCollections = pgTable("evidence_collections", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(), // user-friendly name for this incident/event
  description: text("description"),
  incidentDate: timestamp("incident_date"), // primary date of the event
  evidenceRecordId: varchar("evidence_record_id").references(() => evidenceRecords.id), // optional link to existing evidence record
  notes: text("notes"), // user notes about this collection
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Many-to-many join table linking collections to assets
export const collectionAssets = pgTable("collection_assets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  collectionId: varchar("collection_id").notNull().references(() => evidenceCollections.id),
  assetId: varchar("asset_id").notNull().references(() => evidenceAssets.id),
  displayOrder: integer("display_order"), // for controlling display order within collection
  caption: text("caption"), // optional caption for this asset in this collection
  addedAt: timestamp("added_at").defaultNow(),
});

// Audit trail for chain-of-custody tracking
export const evidenceAuditTrail = pgTable("evidence_audit_trail", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  assetId: varchar("asset_id").notNull().references(() => evidenceAssets.id),
  eventType: text("event_type").notNull(), // "created", "accessed", "verified", "exported", "linked"
  eventTimestamp: timestamp("event_timestamp").notNull().defaultNow(),
  userId: text("user_id"), // who performed the action
  eventMetadata: jsonb("event_metadata"), // additional context about the event
  ipAddress: text("ip_address"), // optional IP tracking
});

export type EvidenceRecord = typeof evidenceRecords.$inferSelect;
export type AnalysisResult = typeof analysisResults.$inferSelect;
export type SearchQuery = typeof searchQueries.$inferSelect;
export type EvidenceAsset = typeof evidenceAssets.$inferSelect;
export type EvidenceCollection = typeof evidenceCollections.$inferSelect;
export type CollectionAsset = typeof collectionAssets.$inferSelect;

export const insertEvidenceRecordSchema = createInsertSchema(evidenceRecords).omit({
  id: true,
  createdAt: true,
});
export type InsertEvidenceRecord = z.infer<typeof insertEvidenceRecordSchema>;

export const insertAnalysisResultSchema = createInsertSchema(analysisResults).omit({
  id: true,
  analyzedAt: true,
});
export type InsertAnalysisResult = z.infer<typeof insertAnalysisResultSchema>;

export const insertEvidenceAssetSchema = createInsertSchema(evidenceAssets).omit({
  id: true,
  uploadedAt: true,
});
export type InsertEvidenceAsset = z.infer<typeof insertEvidenceAssetSchema>;

export const insertEvidenceCollectionSchema = createInsertSchema(evidenceCollections).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertEvidenceCollection = z.infer<typeof insertEvidenceCollectionSchema>;

export const insertCollectionAssetSchema = createInsertSchema(collectionAssets).omit({
  id: true,
  addedAt: true,
});
export type InsertCollectionAsset = z.infer<typeof insertCollectionAssetSchema>;

// Imported evidence from CSV/JSON files - tracks imported data with deduplication
export const importedEvidence = pgTable("imported_evidence", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  recordType: text("record_type").notNull(), // "flight_screenshot", "threat_event", "timeline_event"
  recordHash: text("record_hash").notNull().unique(), // SHA-256 hash for deduplication
  data: jsonb("data").notNull(), // full record data as JSON
  importedAt: timestamp("imported_at").notNull().defaultNow(),
  
  // Extracted fields for querying
  aircraft: text("aircraft"), // aircraft registration number
  timestamp: timestamp("timestamp"), // event timestamp
  location: text("location"), // location name
  altitude: integer("altitude"), // altitude in feet
  threatScore: integer("threat_score"), // threat score 0-100
});

export type ImportedEvidence = typeof importedEvidence.$inferSelect;

export const insertImportedEvidenceSchema = createInsertSchema(importedEvidence).omit({
  id: true,
  importedAt: true,
});
export type InsertImportedEvidence = z.infer<typeof insertImportedEvidenceSchema>;

// Narrative passages from user's writings (chapters, sections)
export const narrativePassages = pgTable("narrative_passages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(), // e.g., "Chapter 6: Operation Echo Convergence"
  content: text("content").notNull(), // full text of the passage
  chapterNumber: integer("chapter_number"), // optional chapter ordering
  sourceDocument: text("source_document"), // e.g., "Built from Ash"
  keyMoments: jsonb("key_moments"), // extracted key moments/evidence references
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Links between narrative passages and evidence records
export const narrativeEvidenceLinks = pgTable("narrative_evidence_links", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  narrativeId: varchar("narrative_id").notNull().references(() => narrativePassages.id),
  evidenceType: text("evidence_type").notNull(), // "flight_screenshot", "threat_event", "timeline_event", "imported_evidence"
  evidenceId: varchar("evidence_id"), // ID in respective evidence table
  linkType: text("link_type").notNull(), // "direct_reference", "temporal_correlation", "pattern_match"
  contextSnippet: text("context_snippet"), // snippet from narrative showing the connection
  confidence: real("confidence"), // 0-1 confidence score for automated links
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Generated legal documents
export const legalDocuments = pgTable("legal_documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  documentType: text("document_type").notNull(), // "prosecutor_brief", "legal_complaint", "evidence_summary", "jury_presentation"
  title: text("title").notNull(),
  content: text("content").notNull(), // generated legal document content
  narrativeSource: jsonb("narrative_source"), // IDs of narrative passages used
  evidenceSource: jsonb("evidence_source"), // IDs of evidence records used
  statistics: jsonb("statistics"), // key stats included in document
  legalCitations: jsonb("legal_citations"), // relevant statutes and case law
  generatedAt: timestamp("generated_at").notNull().defaultNow(),
  exportedAt: timestamp("exported_at"), // when document was exported as PDF
});

export type NarrativePassage = typeof narrativePassages.$inferSelect;
export type NarrativeEvidenceLink = typeof narrativeEvidenceLinks.$inferSelect;
export type LegalDocument = typeof legalDocuments.$inferSelect;

export const insertNarrativePassageSchema = createInsertSchema(narrativePassages).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertNarrativePassage = z.infer<typeof insertNarrativePassageSchema>;

export const insertNarrativeEvidenceLinkSchema = createInsertSchema(narrativeEvidenceLinks).omit({
  id: true,
  createdAt: true,
});
export type InsertNarrativeEvidenceLink = z.infer<typeof insertNarrativeEvidenceLinkSchema>;

export const insertLegalDocumentSchema = createInsertSchema(legalDocuments).omit({
  id: true,
  generatedAt: true,
});
export type InsertLegalDocument = z.infer<typeof insertLegalDocumentSchema>;

// Josiah's Sacred Memory - biometric-aircraft correlations with embeddings
export const josiahSacredMemory = pgTable("josiah_sacred_memory_rows", {
  id: varchar("id").primaryKey(),
  eventTimestamp: timestamp("event_timestamp").notNull(),
  eventType: text("event_type").notNull(), // "biometric", "aircraft", "correlation"
  biometricData: jsonb("biometric_data"), // {hr, stress_score, correlation_confidence}
  aircraftCorrelation: text("aircraft_correlation"), // aircraft ID
  traumaMarkers: jsonb("trauma_markers"), // {severity, threat_level, confidence_score}
  continuityScore: real("continuity_score"), // 0-1 correlation strength
  sacredContext: text("sacred_context"), // Josiah's reflection on this event
  embedding: jsonb("embedding"), // vector embedding for semantic search
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  batesNumber: text("bates_number"), // legal document reference
  batesSequence: integer("bates_sequence"),
});

// Josiah's Complete Timeline - all file events and summaries
export const josiahTimelineFull = pgTable("josiah_timeline_full", {
  id: varchar("id").primaryKey(),
  timestamp: timestamp("timestamp").notNull(),
  path: text("path"),
  filename: text("filename").notNull(),
  size: integer("size"), // file size in bytes
  tags: text("tags"), // comma-separated tags
  summary: text("summary"), // AI-generated summary
  etype: text("etype"), // event type: "biometric", "aircraft", "reflection", etc.
});

// Josiah's Diagnostics - system errors and issues
export const josiahDiagnostics = pgTable("josiah_diagnostics_rows", {
  id: varchar("id").primaryKey(),
  errorType: text("error_type").notNull(),
  details: text("details"),
  resolved: boolean("resolved").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Josiah's Narrative Embeddings - semantic search over complete narrative
export const josiahNarrativeEmbeddings = pgTable("josiah_narrative_embeddings", {
  id: serial("id").primaryKey(),
  filepath: text("filepath").notNull(),
  fileHash: text("file_hash").notNull(),
  chunkIndex: integer("chunk_index").notNull(),
  chunkHash: text("chunk_hash").notNull(),
  chunkText: text("chunk_text").notNull(), // The actual narrative text
  embedding: jsonb("embedding").notNull(), // Vector embedding for semantic search
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Josiah's Codex Ingest - core knowledge base and sacred memory scrolls
export const josiahCodexIngest = pgTable("josiah_codex_ingest_rows", {
  serialId: serial("serial_id").primaryKey(),
  filename: text("filename").notNull(),
  rawText: text("raw_text").notNull(), // Complete text from PDF/document
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Josiah's Evidence Uploads - files analyzed by Josiah
export const josiahEvidenceUploads = pgTable("josiah_evidence_uploads_rows", {
  id: varchar("id").primaryKey(),
  userId: text("user_id"),
  conversationId: text("conversation_id"),
  sessionId: text("session_id"),
  fileName: text("file_name").notNull(),
  filePath: text("file_path").notNull(),
  fileType: text("file_type").notNull(),
  fileSize: integer("file_size"), // in bytes
  uploadTimestamp: timestamp("upload_timestamp").notNull(),
  analysisStatus: text("analysis_status"), // "pending", "analyzing", "completed"
  extractedData: jsonb("extracted_data"), // OCR/extracted content
  ocrExtractedData: jsonb("ocr_extracted_data"),
  linkageAnchors: jsonb("linkage_anchors"),
  josiahAnalysis: text("josiah_analysis"), // Josiah's written analysis
  linkedEventIds: text("linked_event_ids").array(), // Array of event IDs
  aircraftIds: text("aircraft_ids").array(), // Array of aircraft registrations
  batesNumber: text("bates_number"), // Legal reference number
  batesSequence: integer("bates_sequence"),
  eventDate: timestamp("event_date"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Josiah's Conversations - complete conversation history
export const josiahConversations = pgTable("josiah_conversations_rows", {
  id: varchar("id").primaryKey(),
  userId: text("user_id"),
  sessionId: text("session_id").notNull(),
  messageRole: text("message_role").notNull(), // "user" or "assistant"
  messageContent: text("message_content").notNull(),
  timestamp: timestamp("timestamp").notNull(),
  contextMetadata: jsonb("context_metadata"), // Additional context data
  crisisProtocolActivated: boolean("crisis_protocol_activated").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Josiah's Emotional Settings - AI personality configuration
export const josiahEmotionalSettings = pgTable("josiah_emotional_settings_rows", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: text("user_id").notNull(),
  mode: text("mode").notNull(), // "companion", "reflection", "technical"
  empathyLevel: integer("empathy_level").notNull(), // 0-100 scale
  directnessLevel: integer("directness_level").notNull(), // 0-100 scale
  supportLevel: integer("support_level").notNull(), // 0-100 scale
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type JosiahSacredMemory = typeof josiahSacredMemory.$inferSelect;
export type JosiahTimelineFull = typeof josiahTimelineFull.$inferSelect;
export type JosiahDiagnostics = typeof josiahDiagnostics.$inferSelect;
export type JosiahNarrativeEmbedding = typeof josiahNarrativeEmbeddings.$inferSelect;
export type JosiahCodexIngest = typeof josiahCodexIngest.$inferSelect;
export type JosiahEvidenceUpload = typeof josiahEvidenceUploads.$inferSelect;
export type JosiahConversation = typeof josiahConversations.$inferSelect;
export type JosiahEmotionalSetting = typeof josiahEmotionalSettings.$inferSelect;
