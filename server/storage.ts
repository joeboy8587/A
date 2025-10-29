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
  async getEvidenceRecords(limit: number = 100, offset: number = 0): Promise<EvidenceRecord[]> {
    const records = await db
      .select()
      .from(evidenceRecords)
      .orderBy(desc(evidenceRecords.timestamp))
      .limit(limit)
      .offset(offset);
    return records;
  }

  async searchEvidenceRecords(query: string): Promise<EvidenceRecord[]> {
    if (!query.trim()) {
      return this.getEvidenceRecords(50);
    }
    
    const records = await db
      .select()
      .from(evidenceRecords)
      .where(
        or(
          like(evidenceRecords.description, `%${query}%`),
          like(evidenceRecords.recordType, `%${query}%`),
          like(evidenceRecords.category, `%${query}%`)
        )
      )
      .orderBy(desc(evidenceRecords.timestamp))
      .limit(100);
    return records;
  }

  async getEvidenceRecord(id: string): Promise<EvidenceRecord | undefined> {
    const [record] = await db
      .select()
      .from(evidenceRecords)
      .where(eq(evidenceRecords.id, id));
    return record || undefined;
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
    // Get total records count
    const [totalResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(evidenceRecords);
    const totalRecords = totalResult?.count || 0;

    // Get actionable evidence count (those with high strength)
    const [actionableResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(evidenceRecords)
      .where(
        or(
          eq(evidenceRecords.legalStrength, "strong"),
          eq(evidenceRecords.legalStrength, "conclusive")
        )
      );
    const actionableEvidence = actionableResult?.count || 0;

    // Get strength distribution
    const strengthCounts = await db
      .select({
        strength: evidenceRecords.legalStrength,
        count: sql<number>`count(*)::int`,
      })
      .from(evidenceRecords)
      .groupBy(evidenceRecords.legalStrength);

    const strengthDistribution = {
      weak: 0,
      moderate: 0,
      strong: 0,
      conclusive: 0,
    };

    strengthCounts.forEach((row) => {
      const strength = row.strength?.toLowerCase() || "weak";
      if (strength in strengthDistribution) {
        strengthDistribution[strength as keyof typeof strengthDistribution] = row.count;
      }
    });

    // Get category counts
    const categoryCounts = await db
      .select({
        category: evidenceRecords.category,
        count: sql<number>`count(*)::int`,
      })
      .from(evidenceRecords)
      .where(sql`${evidenceRecords.category} IS NOT NULL`)
      .groupBy(evidenceRecords.category)
      .limit(10);

    const categories: Record<string, number> = {};
    categoryCounts.forEach((row) => {
      if (row.category) {
        categories[row.category] = row.count;
      }
    });

    return {
      totalRecords,
      actionableEvidence,
      strengthDistribution,
      categories,
    };
  }

  async saveSearchQuery(query: string, filters: any[], resultCount: number): Promise<void> {
    const id = randomUUID();
    await db.insert(searchQueries).values({
      id,
      query,
      filters: filters as any,
      resultCount,
    });
  }

  async getSearchHistory(limit: number = 10) {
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
  }
}

export const storage = new DatabaseStorage();
