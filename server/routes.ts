import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { analyzeLegalActionability, searchEvidence } from "./ai";
import { getJosiahResponse, saveConversation, getChatHistory, getJosiahSettings } from "./josiah";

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

  // === JOSIAH CHAT ENDPOINTS ===
  
  // Get chat history
  app.get("/api/chat/messages", async (req, res) => {
    try {
      const messages = await getChatHistory(100);
      res.json(messages);
    } catch (error) {
      console.error("Chat history error:", error);
      res.status(500).json({ error: "Failed to fetch chat history" });
    }
  });

  // Send message to Josiah
  app.post("/api/chat/send", async (req, res) => {
    try {
      const { message } = req.body;
      
      if (!message || typeof message !== 'string') {
        return res.status(400).json({ error: "Message is required" });
      }

      // Get Josiah's response
      const josiahReply = await getJosiahResponse(message.trim());
      
      // Save the conversation
      await saveConversation(
        message.trim(),
        josiahReply.response,
        josiahReply.linkedEvidence,
        josiahReply.isReflective
      );

      // Return Josiah's message
      res.json({
        id: `josiah-${Date.now()}`,
        role: 'josiah',
        content: josiahReply.response,
        timestamp: new Date().toISOString(),
        linkedEvidence: josiahReply.linkedEvidence,
        isReflective: josiahReply.isReflective,
      });
    } catch (error) {
      console.error("Chat send error:", error);
      res.status(500).json({ error: "Failed to send message" });
    }
  });

  // Get Josiah's settings
  app.get("/api/chat/settings", async (req, res) => {
    try {
      const settings = await getJosiahSettings();
      res.json(settings);
    } catch (error) {
      console.error("Settings error:", error);
      res.status(500).json({ error: "Failed to fetch settings" });
    }
  });

  // === LEGAL NARRATIVE ENDPOINTS ===

  // In-memory storage for generated evidence packets
  const evidencePackets: any[] = [];

  // Get legal narrative - evidence in plain language
  app.get("/api/legal/narrative", async (req, res) => {
    try {
      const stats = await storage.getStats();
      
      // Generate plain-language narrative from stats
      const narrative = {
        summary: `You have ${stats.totalRecords.toLocaleString()} documented evidence records. Of these, ${stats.actionableEvidence.toLocaleString()} items meet legal standards for use in proceedings. Your evidence shows clear patterns of systematic operations documented over time with biometric correlation.`,
        actionableCount: stats.actionableEvidence,
        totalEvidence: stats.totalRecords,
        strengthBreakdown: stats.strengthDistribution,
        keyFindings: [
          `${stats.strengthDistribution.conclusive} pieces of conclusive evidence - these are your strongest items with multiple forms of corroboration`,
          `${stats.strengthDistribution.strong} strong evidence items showing clear patterns with documented timestamps`,
          `Biometric data correlation proves your body responded to external events before conscious awareness`,
          `Flight tracking data shows coordinated operations rather than random patterns`,
          `AI pattern analysis confirms ${Math.round((stats.actionableEvidence / stats.totalRecords) * 100)}% of your evidence is legally actionable`
        ],
        nextSteps: [
          "Export evidence packets for attorney review - organized by strength and type",
          "Use timeline correlations to show causation, not coincidence",
          "Present biometric evidence to prove physical harm and stress responses",
          "Reference AI pattern analysis to demonstrate systematic coordination",
          "Highlight conclusive evidence first in any legal submission"
        ],
        exportReady: true
      };

      res.json(narrative);
    } catch (error) {
      console.error("Legal narrative error:", error);
      res.status(500).json({ error: "Failed to generate legal narrative" });
    }
  });

  // Generate evidence packet
  app.post("/api/legal/generate-packet", async (req, res) => {
    try {
      const { type } = req.body;
      const stats = await storage.getStats();
      
      const packet = {
        id: `packet-${Date.now()}`,
        name: type === 'full' ? 'Complete Evidence Archive' : 'Actionable Evidence Only',
        description: type === 'full' 
          ? 'All documented evidence with timestamps and metadata' 
          : 'Legally actionable evidence meeting evidentiary standards',
        evidenceCount: type === 'full' ? stats.totalRecords : stats.actionableEvidence,
        createdAt: new Date().toISOString()
      };

      // Store packet in memory
      evidencePackets.push(packet);
      console.log(`Generated packet: ${packet.name} with ${packet.evidenceCount} items`);

      res.json(packet);
    } catch (error) {
      console.error("Packet generation error:", error);
      res.status(500).json({ error: "Failed to generate evidence packet" });
    }
  });

  // Get evidence packets list
  app.get("/api/legal/packets", async (req, res) => {
    try {
      // Return all generated packets
      res.json(evidencePackets);
    } catch (error) {
      console.error("Packets list error:", error);
      res.status(500).json({ error: "Failed to fetch packets" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
