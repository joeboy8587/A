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

export type EvidenceRecord = typeof evidenceRecords.$inferSelect;
export type AnalysisResult = typeof analysisResults.$inferSelect;
export type SearchQuery = typeof searchQueries.$inferSelect;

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
