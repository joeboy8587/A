import {
  type EvidenceRecord,
  type AnalysisResult,
  type InsertEvidenceRecord,
  type InsertAnalysisResult,
  evidenceRecords,
  analysisResults,
  searchQueries,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, sql, like, or } from "drizzle-orm";
import { randomUUID } from "crypto";
import { evidenceAggregator, type UnifiedEvidence } from "./evidence-aggregator";

export interface IStorage {
  // Evidence Records
  getEvidenceRecords(limit?: number, offset?: number): Promise<EvidenceRecord[]>;
  searchEvidenceRecords(query: string): Promise<EvidenceRecord[]>;
  getEvidenceRecord(id: string): Promise<EvidenceRecord | undefined>;
  
  // Analysis Results
  getAnalysisResults(): Promise<AnalysisResult[]>;
  createAnalysisResult(result: InsertAnalysisResult): Promise<AnalysisResult>;
  
  // Stats
  getStats(): Promise<{
    totalRecords: number;
    actionableEvidence: number;
    strengthDistribution: {
      weak: number;
      moderate: number;
      strong: number;
      conclusive: number;
    };
    categories: Record<string, number>;
  }>;
  
  // Search History
  saveSearchQuery(query: string, filters: any[], resultCount: number): Promise<void>;
  getSearchHistory(limit?: number): Promise<Array<{ id: string; query: string; createdAt: string }>>;
}

export class DatabaseStorage implements IStorage {
  // Helper to convert UnifiedEvidence to EvidenceRecord format
  private toEvidenceRecord(unified: UnifiedEvidence): EvidenceRecord {
    return {
      id: unified.id,
      recordType: unified.recordType,
      timestamp: unified.timestamp,
      source: unified.source,
      metadata: unified.metadata,
      legalStrength: unified.legalStrength || null,
      actionability: unified.actionability || null,
      category: unified.category,
      description: unified.description,
      createdAt: new Date(),
    };
  }

  async getEvidenceRecords(limit: number = 100, offset: number = 0): Promise<EvidenceRecord[]> {
    const unified = await evidenceAggregator.getAllEvidence(limit, offset);
    return unified.map(u => this.toEvidenceRecord(u));
  }

  async searchEvidenceRecords(query: string): Promise<EvidenceRecord[]> {
    if (!query.trim()) {
      return this.getEvidenceRecords(50);
    }
    
    const unified = await evidenceAggregator.searchEvidence(query);
    return unified.map(u => this.toEvidenceRecord(u));
  }

  async getEvidenceRecord(id: string): Promise<EvidenceRecord | undefined> {
    // Try to find in aggregated results
    const all = await evidenceAggregator.getAllEvidence(1000);
    const found = all.find(e => e.id === id);
    return found ? this.toEvidenceRecord(found) : undefined;
  }

  async getAnalysisResults(): Promise<AnalysisResult[]> {
    const results = await db
      .select()
      .from(analysisResults)
      .orderBy(desc(analysisResults.analyzedAt))
      .limit(100);
    return results;
  }

  async createAnalysisResult(result: InsertAnalysisResult): Promise<AnalysisResult> {
    const id = randomUUID();
    const [created] = await db
      .insert(analysisResults)
      .values({ ...result, id })
      .returning();
    return created;
  }

  async getStats() {
    return evidenceAggregator.getStats();
  }

  async saveSearchQuery(query: string, filters: any[], resultCount: number): Promise<void> {
    // Skip saving to search_queries table if it doesn't exist in external DB
    try {
      const id = randomUUID();
      await db.insert(searchQueries).values({
        id,
        query,
        filters: filters as any,
        resultCount,
      });
    } catch (err) {
      // Silently fail if table doesn't exist - external DB may not have this table
      console.log('Search query not saved - search_queries table may not exist');
    }
  }

  async getSearchHistory(limit: number = 10) {
    try {
      const history = await db
        .select({
          id: searchQueries.id,
          query: searchQueries.query,
          createdAt: searchQueries.createdAt,
        })
        .from(searchQueries)
        .orderBy(desc(searchQueries.createdAt))
        .limit(limit);
      
      return history.map(h => ({
        ...h,
        createdAt: h.createdAt?.toISOString() || new Date().toISOString(),
      }));
    } catch (err) {
      // Return empty array if table doesn't exist
      return [];
    }
  }
}

export const storage = new DatabaseStorage();
