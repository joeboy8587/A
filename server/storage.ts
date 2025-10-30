import {
  type EvidenceRecord,
  type AnalysisResult,
  type InsertEvidenceRecord,
  type InsertAnalysisResult,
  type EvidenceAsset,
  type EvidenceCollection,
  type CollectionAsset,
  type InsertEvidenceAsset,
  type InsertEvidenceCollection,
  type InsertCollectionAsset,
  type ImportedEvidence,
  type InsertImportedEvidence,
  type NarrativePassage,
  type NarrativeEvidenceLink,
  type LegalDocument,
  type InsertNarrativePassage,
  type InsertNarrativeEvidenceLink,
  type InsertLegalDocument,
  evidenceRecords,
  analysisResults,
  searchQueries,
  evidenceAssets,
  evidenceCollections,
  collectionAssets,
  importedEvidence,
  narrativePassages,
  narrativeEvidenceLinks,
  legalDocuments,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, sql, like, or } from "drizzle-orm";
import { randomUUID } from "crypto";
import { evidenceAggregator, type UnifiedEvidence } from "./evidence-aggregator";
import { cryptoIntegrity } from "./crypto-integrity";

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
  
  // Evidence Assets (files and URLs)
  createAsset(asset: InsertEvidenceAsset): Promise<EvidenceAsset>;
  getAsset(id: string): Promise<EvidenceAsset | undefined>;
  getAllAssets(limit?: number, assetType?: string): Promise<EvidenceAsset[]>;
  deleteAsset(id: string): Promise<void>;
  
  // Evidence Collections (linked evidence bundles)
  createCollection(collection: InsertEvidenceCollection): Promise<EvidenceCollection>;
  getCollection(id: string): Promise<EvidenceCollection | undefined>;
  getAllCollections(limit?: number): Promise<EvidenceCollection[]>;
  updateCollection(id: string, updates: Partial<InsertEvidenceCollection>): Promise<EvidenceCollection>;
  deleteCollection(id: string): Promise<void>;
  
  // Collection-Asset Links
  addAssetToCollection(link: InsertCollectionAsset): Promise<CollectionAsset>;
  getCollectionAssets(collectionId: string): Promise<Array<CollectionAsset & { asset: EvidenceAsset }>>;
  removeAssetFromCollection(collectionId: string, assetId: string): Promise<void>;
  
  // Full collection with all assets
  getCollectionWithAssets(collectionId: string): Promise<{
    collection: EvidenceCollection;
    assets: Array<{ asset: EvidenceAsset; caption?: string; displayOrder?: number }>;
  } | undefined>;
  
  // Imported Evidence (from CSV/JSON files)
  createImportedEvidence(evidence: InsertImportedEvidence): Promise<ImportedEvidence>;
  getImportedEvidenceByHash(hash: string): Promise<ImportedEvidence | undefined>;
  getAllImportedEvidence(limit?: number, recordType?: string): Promise<ImportedEvidence[]>;
  
  // Narrative Passages
  createNarrativePassage(passage: InsertNarrativePassage): Promise<NarrativePassage>;
  getNarrativePassage(id: string): Promise<NarrativePassage | undefined>;
  getAllNarrativePassages(): Promise<NarrativePassage[]>;
  updateNarrativePassage(id: string, updates: Partial<InsertNarrativePassage>): Promise<NarrativePassage>;
  deleteNarrativePassage(id: string): Promise<void>;
  
  // Narrative-Evidence Links
  createNarrativeEvidenceLink(link: InsertNarrativeEvidenceLink): Promise<NarrativeEvidenceLink>;
  getNarrativeLinks(narrativeId: string): Promise<NarrativeEvidenceLink[]>;
  
  // Legal Documents
  createLegalDocument(document: InsertLegalDocument): Promise<LegalDocument>;
  getLegalDocument(id: string): Promise<LegalDocument | undefined>;
  getAllLegalDocuments(): Promise<LegalDocument[]>;
  markDocumentExported(id: string): Promise<void>;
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

  // Evidence Assets
  async createAsset(asset: InsertEvidenceAsset): Promise<EvidenceAsset> {
    const id = randomUUID();
    
    // Automatically fetch SHA-256 hash from external database for forensic integrity
    let fileHash = asset.fileHash;
    if (!fileHash && asset.storageLocation) {
      const hashResult = await cryptoIntegrity.generateHashFromExternalFile(asset.storageLocation);
      if (hashResult) {
        fileHash = hashResult.sha256;
      }
    }
    
    // FORENSIC REQUIREMENT: Refuse creation if real file hash unavailable
    // Metadata-based hashes are NOT acceptable - they don't prove file integrity
    // Only actual SHA-256 digests of file content are forensically valid
    if (!fileHash) {
      throw new Error(
        `FORENSIC INTEGRITY VIOLATION: Cannot create asset "${asset.fileName}" - ` +
        `no SHA-256 hash found in external database (file_registry). ` +
        `Forensic-grade evidence requires actual file content hashes, not metadata substitutes. ` +
        `Please ensure this file has been properly hashed in the source database before linking.`
      );
    }
    
    const [created] = await db
      .insert(evidenceAssets)
      .values({ ...asset, id, fileHash })
      .returning();
    
    // Log creation event in audit trail for chain-of-custody
    await cryptoIntegrity.logAuditEvent({
      assetId: created.id,
      eventType: "created",
      metadata: {
        assetType: created.assetType,
        fileName: created.fileName,
        sha256: fileHash,
        capturedAt: created.capturedAt,
        hashSource: "file_registry",
        forensicGrade: true,
      },
    });
    
    return created;
  }

  async getAsset(id: string): Promise<EvidenceAsset | undefined> {
    const [asset] = await db
      .select()
      .from(evidenceAssets)
      .where(eq(evidenceAssets.id, id));
    return asset;
  }

  async getAllAssets(limit: number = 100, assetType?: string): Promise<EvidenceAsset[]> {
    let query = db
      .select()
      .from(evidenceAssets)
      .orderBy(desc(evidenceAssets.uploadedAt))
      .limit(limit);
    
    if (assetType) {
      query = query.where(eq(evidenceAssets.assetType, assetType)) as any;
    }
    
    return await query;
  }

  async deleteAsset(id: string): Promise<void> {
    await db
      .delete(evidenceAssets)
      .where(eq(evidenceAssets.id, id));
  }

  // Evidence Collections
  async createCollection(collection: InsertEvidenceCollection): Promise<EvidenceCollection> {
    const id = randomUUID();
    const [created] = await db
      .insert(evidenceCollections)
      .values({ ...collection, id })
      .returning();
    return created;
  }

  async getCollection(id: string): Promise<EvidenceCollection | undefined> {
    const [collection] = await db
      .select()
      .from(evidenceCollections)
      .where(eq(evidenceCollections.id, id));
    return collection;
  }

  async getAllCollections(limit: number = 100): Promise<EvidenceCollection[]> {
    return await db
      .select()
      .from(evidenceCollections)
      .orderBy(desc(evidenceCollections.createdAt))
      .limit(limit);
  }

  async updateCollection(id: string, updates: Partial<InsertEvidenceCollection>): Promise<EvidenceCollection> {
    const [updated] = await db
      .update(evidenceCollections)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(evidenceCollections.id, id))
      .returning();
    return updated;
  }

  async deleteCollection(id: string): Promise<void> {
    // First delete all collection-asset links
    await db
      .delete(collectionAssets)
      .where(eq(collectionAssets.collectionId, id));
    
    // Then delete the collection
    await db
      .delete(evidenceCollections)
      .where(eq(evidenceCollections.id, id));
  }

  // Collection-Asset Links
  async addAssetToCollection(link: InsertCollectionAsset): Promise<CollectionAsset> {
    const id = randomUUID();
    const [created] = await db
      .insert(collectionAssets)
      .values({ ...link, id })
      .returning();
    
    // Log linking event in audit trail
    await cryptoIntegrity.logAuditEvent({
      assetId: link.assetId,
      eventType: "linked",
      metadata: {
        collectionId: link.collectionId,
        displayOrder: link.displayOrder,
        caption: link.caption,
      },
    });
    
    return created;
  }

  async getCollectionAssets(collectionId: string): Promise<Array<CollectionAsset & { asset: EvidenceAsset }>> {
    const results = await db
      .select()
      .from(collectionAssets)
      .innerJoin(evidenceAssets, eq(collectionAssets.assetId, evidenceAssets.id))
      .where(eq(collectionAssets.collectionId, collectionId))
      .orderBy(collectionAssets.displayOrder);
    
    return results.map(r => ({
      ...r.collection_assets,
      asset: r.evidence_assets,
    }));
  }

  async removeAssetFromCollection(collectionId: string, assetId: string): Promise<void> {
    await db
      .delete(collectionAssets)
      .where(
        sql`${collectionAssets.collectionId} = ${collectionId} AND ${collectionAssets.assetId} = ${assetId}`
      );
  }

  async getCollectionWithAssets(collectionId: string): Promise<{
    collection: EvidenceCollection;
    assets: Array<{ asset: EvidenceAsset; caption?: string; displayOrder?: number }>;
  } | undefined> {
    const collection = await this.getCollection(collectionId);
    if (!collection) return undefined;
    
    const linkedAssets = await this.getCollectionAssets(collectionId);
    
    return {
      collection,
      assets: linkedAssets.map(la => ({
        asset: la.asset,
        caption: la.caption || undefined,
        displayOrder: la.displayOrder || undefined,
      })),
    };
  }

  // Imported Evidence methods
  async createImportedEvidence(evidence: InsertImportedEvidence): Promise<ImportedEvidence> {
    const id = randomUUID();
    const [created] = await db
      .insert(importedEvidence)
      .values({ ...evidence, id })
      .returning();
    
    return created;
  }

  async getImportedEvidenceByHash(hash: string): Promise<ImportedEvidence | undefined> {
    const [evidence] = await db
      .select()
      .from(importedEvidence)
      .where(eq(importedEvidence.recordHash, hash))
      .limit(1);
    
    return evidence;
  }

  async getAllImportedEvidence(limit = 1000, recordType?: string): Promise<ImportedEvidence[]> {
    let query = db
      .select()
      .from(importedEvidence)
      .orderBy(desc(importedEvidence.importedAt));
    
    if (recordType) {
      query = query.where(eq(importedEvidence.recordType, recordType)) as any;
    }
    
    return await query.limit(limit);
  }

  // Narrative Passages methods
  async createNarrativePassage(passage: InsertNarrativePassage): Promise<NarrativePassage> {
    const id = randomUUID();
    const [created] = await db
      .insert(narrativePassages)
      .values({ ...passage, id })
      .returning();
    
    return created;
  }

  async getNarrativePassage(id: string): Promise<NarrativePassage | undefined> {
    const [passage] = await db
      .select()
      .from(narrativePassages)
      .where(eq(narrativePassages.id, id))
      .limit(1);
    
    return passage;
  }

  async getAllNarrativePassages(): Promise<NarrativePassage[]> {
    return await db
      .select()
      .from(narrativePassages)
      .orderBy(narrativePassages.chapterNumber, desc(narrativePassages.createdAt));
  }

  async updateNarrativePassage(id: string, updates: Partial<InsertNarrativePassage>): Promise<NarrativePassage> {
    const [updated] = await db
      .update(narrativePassages)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(narrativePassages.id, id))
      .returning();
    
    return updated;
  }

  async deleteNarrativePassage(id: string): Promise<void> {
    await db
      .delete(narrativePassages)
      .where(eq(narrativePassages.id, id));
  }

  // Narrative-Evidence Links methods
  async createNarrativeEvidenceLink(link: InsertNarrativeEvidenceLink): Promise<NarrativeEvidenceLink> {
    const id = randomUUID();
    const [created] = await db
      .insert(narrativeEvidenceLinks)
      .values({ ...link, id })
      .returning();
    
    return created;
  }

  async getNarrativeLinks(narrativeId: string): Promise<NarrativeEvidenceLink[]> {
    return await db
      .select()
      .from(narrativeEvidenceLinks)
      .where(eq(narrativeEvidenceLinks.narrativeId, narrativeId))
      .orderBy(desc(narrativeEvidenceLinks.confidence));
  }

  // Legal Documents methods
  async createLegalDocument(document: InsertLegalDocument): Promise<LegalDocument> {
    const id = randomUUID();
    const [created] = await db
      .insert(legalDocuments)
      .values({ ...document, id })
      .returning();
    
    return created;
  }

  async getLegalDocument(id: string): Promise<LegalDocument | undefined> {
    const [document] = await db
      .select()
      .from(legalDocuments)
      .where(eq(legalDocuments.id, id))
      .limit(1);
    
    return document;
  }

  async getAllLegalDocuments(): Promise<LegalDocument[]> {
    return await db
      .select()
      .from(legalDocuments)
      .orderBy(desc(legalDocuments.generatedAt));
  }

  async markDocumentExported(id: string): Promise<void> {
    await db
      .update(legalDocuments)
      .set({ exportedAt: new Date() })
      .where(eq(legalDocuments.id, id));
  }
}

export const storage = new DatabaseStorage();
