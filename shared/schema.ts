import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, jsonb, real, boolean } from "drizzle-orm/pg-core";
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
