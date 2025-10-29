import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { analyzeLegalActionability, searchEvidence } from "./ai";

export async function registerRoutes(app: Express): Promise<Server> {
  // Dashboard stats endpoint
  app.get("/api/stats", async (req, res) => {
    try {
      const stats = await storage.getStats();
      res.json(stats);
    } catch (error) {
      console.error("Stats error:", error);
      res.status(500).json({ error: "Failed to fetch statistics" });
    }
  });

  // Evidence records endpoint
  app.get("/api/evidence", async (req, res) => {
    try {
      const searchTerm = req.query.searchTerm as string;
      const limit = parseInt(req.query.limit as string) || 100;
      const offset = parseInt(req.query.offset as string) || 0;

      let records;
      if (searchTerm) {
        records = await storage.searchEvidenceRecords(searchTerm);
      } else {
        records = await storage.getEvidenceRecords(limit, offset);
      }
      
      res.json(records);
    } catch (error) {
      console.error("Evidence fetch error:", error);
      res.status(500).json({ error: "Failed to fetch evidence records" });
    }
  });

  // Single evidence record endpoint
  app.get("/api/evidence/:id", async (req, res) => {
    try {
      const record = await storage.getEvidenceRecord(req.params.id);
      if (!record) {
        return res.status(404).json({ error: "Record not found" });
      }
      res.json(record);
    } catch (error) {
      console.error("Evidence fetch error:", error);
      res.status(500).json({ error: "Failed to fetch evidence record" });
    }
  });

  // Advanced search with AI
  app.post("/api/search", async (req, res) => {
    try {
      const { query, filters = [] } = req.body;
      
      // Get AI insights
      const aiInsights = await searchEvidence(query, filters);
      
      // Search evidence records
      const results = await storage.searchEvidenceRecords(query);
      
      // Save search query
      await storage.saveSearchQuery(query, filters, results.length);
      
      res.json({
        results,
        insights: aiInsights.insights,
      });
    } catch (error) {
      console.error("Search error:", error);
      res.status(500).json({ error: "Search failed" });
    }
  });

  // Search history endpoint
  app.get("/api/search-history", async (req, res) => {
    try {
      const history = await storage.getSearchHistory(10);
      res.json(history);
    } catch (error) {
      console.error("Search history error:", error);
      res.status(500).json({ error: "Failed to fetch search history" });
    }
  });

  // Analysis results endpoint
  app.get("/api/analyses", async (req, res) => {
    try {
      const analyses = await storage.getAnalysisResults();
      res.json(analyses);
    } catch (error) {
      console.error("Analyses fetch error:", error);
      res.status(500).json({ error: "Failed to fetch analyses" });
    }
  });

  // Analyze single record
  app.post("/api/analyze/:id", async (req, res) => {
    try {
      const record = await storage.getEvidenceRecord(req.params.id);
      if (!record) {
        return res.status(404).json({ error: "Record not found" });
      }

      const analysis = await analyzeLegalActionability({
        recordType: record.recordType,
        description: record.description || "",
        metadata: record.metadata,
        timestamp: record.timestamp.toISOString(),
      });

      // Save analysis result
      const saved = await storage.createAnalysisResult({
        recordId: record.id,
        analysisType: "legal_actionability",
        confidence: analysis.confidence,
        findings: analysis as any,
        legalImplications: analysis.legalImplications as any,
        strengthIndicator: analysis.strengthIndicator,
        provable: analysis.provable,
      });

      res.json(saved);
    } catch (error) {
      console.error("Analysis error:", error);
      res.status(500).json({ error: "Analysis failed" });
    }
  });

  // Analyze all records
  app.post("/api/analyze-all", async (req, res) => {
    try {
      // Get a sample of records to analyze
      const records = await storage.getEvidenceRecords(10, 0);
      let analyzed = 0;

      for (const record of records) {
        try {
          const analysis = await analyzeLegalActionability({
            recordType: record.recordType,
            description: record.description || "",
            metadata: record.metadata,
            timestamp: record.timestamp.toISOString(),
          });

          await storage.createAnalysisResult({
            recordId: record.id,
            analysisType: "legal_actionability",
            confidence: analysis.confidence,
            findings: analysis as any,
            legalImplications: analysis.legalImplications as any,
            strengthIndicator: analysis.strengthIndicator,
            provable: analysis.provable,
          });
          
          analyzed++;
        } catch (err) {
          console.error(`Failed to analyze record ${record.id}:`, err);
        }
      }

      res.json({ message: "Analysis complete", analyzed });
    } catch (error) {
      console.error("Batch analysis error:", error);
      res.status(500).json({ error: "Batch analysis failed" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
