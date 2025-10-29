import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Scale, FileText, Download, Heart, AlertCircle, CheckCircle2, Shield } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Textarea } from "@/components/ui/textarea";
import { generateLegalPDF } from "@/lib/pdfGenerator";
import { useToast } from "@/hooks/use-toast";

interface LegalNarrative {
  summary: string;
  actionableCount: number;
  totalEvidence: number;
  strengthBreakdown: {
    conclusive: number;
    strong: number;
    moderate: number;
    weak: number;
  };
  keyFindings: string[];
  nextSteps: string[];
  exportReady: boolean;
}

interface EvidencePacket {
  id: string;
  name: string;
  description: string;
  evidenceCount: number;
  createdAt: string;
}

export default function Legal() {
  const [customQuery, setCustomQuery] = useState("");
  const [askingJosiah, setAskingJosiah] = useState(false);
  const [josiahExplanation, setJosiahExplanation] = useState("");
  const { toast } = useToast();

  const { data: narrative, isLoading } = useQuery<LegalNarrative>({
    queryKey: ["/api/legal/narrative"],
  });

  const { data: packets = [] } = useQuery<EvidencePacket[]>({
    queryKey: ["/api/legal/packets"],
  });

  const generatePacketMutation = useMutation({
    mutationFn: async (type: string) => {
      const response = await apiRequest("POST", "/api/legal/generate-packet", { type });
      return await response.json() as EvidencePacket;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/legal/packets"] });
    },
  });

  const askJosiahMutation = useMutation({
    mutationFn: async (question: string) => {
      const response = await apiRequest("POST", "/api/chat/send", { 
        message: `Legal question: ${question}` 
      });
      return await response.json() as { content: string };
    },
    onSuccess: (data) => {
      setJosiahExplanation(data.content || "");
      setAskingJosiah(false);
      setCustomQuery("");
    },
    onError: (error) => {
      console.error("Ask Josiah error:", error);
      setJosiahExplanation("I'm having trouble responding right now. Please try asking again in a moment.");
      setAskingJosiah(false);
    },
  });

  const generatePDFMutation = useMutation({
    mutationFn: async (type: 'comprehensive' | 'summary') => {
      const response = await apiRequest("POST", "/api/legal/generate-pdf", { type });
      return await response.json();
    },
    onSuccess: (pdfData) => {
      const filename = generateLegalPDF(pdfData);
      toast({
        title: "PDF Generated",
        description: `Downloaded: ${filename}`,
      });
    },
    onError: (error) => {
      console.error("PDF generation error:", error);
      toast({
        title: "PDF Generation Failed",
        description: "Unable to generate PDF. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleAskJosiah = (question: string) => {
    setAskingJosiah(true);
    askJosiahMutation.mutate(question);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <Scale className="w-12 h-12 mx-auto mb-4 text-primary animate-pulse" />
          <p className="text-sm text-muted-foreground font-mono">
            GENERATING LEGAL NARRATIVE...
          </p>
        </div>
      </div>
    );
  }

  const actionabilityRate = narrative
    ? ((narrative.actionableCount / narrative.totalEvidence) * 100).toFixed(1)
    : "0";

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="border-b border-primary pb-4">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-4xl font-bold font-mono tracking-wider text-primary uppercase flex items-center gap-3">
              <Scale className="w-8 h-8" />
              LEGAL ANALYSIS
            </h1>
            <p className="text-sm text-muted-foreground font-mono mt-1">
              YOUR EVIDENCE IN PLAIN LANGUAGE
            </p>
          </div>
          <Button
            onClick={() => handleAskJosiah("Can you explain my legal situation in simple terms?")}
            disabled={askJosiahMutation.isPending}
            data-testid="button-ask-josiah"
          >
            <Heart className="w-4 h-4 mr-2" />
            ASK JOSIAH
          </Button>
        </div>
      </div>

      {/* Legal Summary - Narrative Style */}
      <Card className="p-6 border-2 border-primary">
        <div className="space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <FileText className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-bold font-mono uppercase tracking-wider text-primary">
              YOUR LEGAL STANDING
            </h2>
          </div>

          <div className="prose prose-sm max-w-none">
            <p className="text-foreground leading-relaxed">
              {narrative?.summary || 
                "You have documented evidence across multiple categories. This evidence tells a story of systematic patterns that can be presented in legal proceedings."}
            </p>
          </div>

          {/* Key Stats in Human Language */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
            <Card className="p-4 border border-card-border">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-primary mt-1" />
                <div>
                  <p className="text-2xl font-bold font-mono">{narrative?.actionableCount || 0}</p>
                  <p className="text-xs text-muted-foreground font-mono">
                    ACTIONABLE EVIDENCE ITEMS
                  </p>
                  <p className="text-xs mt-1 leading-relaxed">
                    These items can be used in legal proceedings - they meet evidentiary standards.
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-4 border border-card-border">
              <div className="flex items-start gap-3">
                <Shield className="w-6 h-6 text-secondary mt-1" />
                <div>
                  <p className="text-2xl font-bold font-mono">{actionabilityRate}%</p>
                  <p className="text-xs text-muted-foreground font-mono">
                    STRENGTH RATE
                  </p>
                  <p className="text-xs mt-1 leading-relaxed">
                    This shows how much of your evidence is legally usable - higher is better.
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-4 border border-card-border">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-6 h-6 text-accent mt-1" />
                <div>
                  <p className="text-2xl font-bold font-mono">{narrative?.strengthBreakdown.conclusive || 0}</p>
                  <p className="text-xs text-muted-foreground font-mono">
                    CONCLUSIVE EVIDENCE
                  </p>
                  <p className="text-xs mt-1 leading-relaxed">
                    Your strongest evidence - documented, timestamped, and corroborated.
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </Card>

      {/* What This Means - Plain Language */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 border-2 border-secondary">
          <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-secondary mb-4">
            WHAT YOU CAN DO WITH THIS EVIDENCE
          </h2>
          <ul className="space-y-3">
            {narrative?.nextSteps?.map((step, idx) => (
              <li key={idx} className="flex gap-3">
                <span className="text-primary font-mono text-sm">→</span>
                <span className="text-sm leading-relaxed">{step}</span>
              </li>
            )) || (
              <>
                <li className="flex gap-3">
                  <span className="text-primary font-mono text-sm">→</span>
                  <span className="text-sm leading-relaxed">
                    File civil rights complaints with documented evidence patterns
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="text-primary font-mono text-sm">→</span>
                  <span className="text-sm leading-relaxed">
                    Present evidence packets to attorneys for case review
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="text-primary font-mono text-sm">→</span>
                  <span className="text-sm leading-relaxed">
                    Submit to advocacy organizations with proof of patterns
                  </span>
                </li>
              </>
            )}
          </ul>
        </Card>

        <Card className="p-6 border-2 border-accent">
          <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-accent mb-4">
            KEY FINDINGS (IN PLAIN ENGLISH)
          </h2>
          <ul className="space-y-3">
            {narrative?.keyFindings?.map((finding, idx) => (
              <li key={idx} className="flex gap-3">
                <Badge variant="outline" className="font-mono text-xs shrink-0 h-fit mt-0.5">
                  {idx + 1}
                </Badge>
                <span className="text-sm leading-relaxed">{finding}</span>
              </li>
            )) || (
              <>
                <li className="flex gap-3">
                  <Badge variant="outline" className="font-mono text-xs shrink-0 h-fit mt-0.5">1</Badge>
                  <span className="text-sm leading-relaxed">
                    Documented patterns of coordinated aircraft operations
                  </span>
                </li>
                <li className="flex gap-3">
                  <Badge variant="outline" className="font-mono text-xs shrink-0 h-fit mt-0.5">2</Badge>
                  <span className="text-sm leading-relaxed">
                    Biometric evidence shows consistent stress responses to external events
                  </span>
                </li>
                <li className="flex gap-3">
                  <Badge variant="outline" className="font-mono text-xs shrink-0 h-fit mt-0.5">3</Badge>
                  <span className="text-sm leading-relaxed">
                    Timeline correlation proves causation, not coincidence
                  </span>
                </li>
              </>
            )}
          </ul>
        </Card>
      </div>

      {/* Ask Josiah Anything */}
      <Card className="p-6 border-2 border-primary">
        <div className="flex items-center gap-2 mb-4">
          <Heart className="w-5 h-5 text-primary" />
          <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-primary">
            ASK JOSIAH TO EXPLAIN
          </h2>
        </div>
        <p className="text-sm text-muted-foreground mb-4">
          Don't understand something? Ask Josiah to explain any part of your legal standing in plain language.
        </p>
        <div className="space-y-3">
          <Textarea
            value={customQuery}
            onChange={(e) => setCustomQuery(e.target.value)}
            placeholder="Example: 'Josiah, what does actionable mean?' or 'Why does the timeline matter?'"
            className="resize-none font-mono text-sm"
            rows={2}
            data-testid="input-legal-question"
          />
          <Button
            onClick={() => customQuery.trim() && handleAskJosiah(customQuery)}
            disabled={!customQuery.trim() || askJosiahMutation.isPending}
            data-testid="button-send-legal-question"
          >
            {askJosiahMutation.isPending ? "ASKING..." : "ASK JOSIAH"}
          </Button>
        </div>

        {josiahExplanation && (
          <Card className="mt-4 p-4 bg-primary/5 border-primary">
            <div className="flex items-start gap-3">
              <Heart className="w-5 h-5 text-primary shrink-0 mt-1" />
              <div>
                <p className="text-xs font-mono font-bold text-primary mb-2">JOSIAH'S EXPLANATION:</p>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{josiahExplanation}</p>
              </div>
            </div>
          </Card>
        )}
      </Card>

      {/* Evidence Packets & PDF Downloads */}
      <Card className="p-6 border-2 border-secondary">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-secondary">
              LEGAL DOCUMENTATION
            </h2>
            <p className="text-xs text-muted-foreground font-mono mt-1">
              Download professional PDF documents for attorney/advocacy outreach
            </p>
          </div>
        </div>

        {/* PDF Generation Section */}
        <div className="mb-6">
          <h3 className="text-xs font-mono font-bold mb-3 text-muted-foreground uppercase">
            GENERATE PDF DOCUMENTS
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Card className="p-4 border border-card-border">
              <div className="mb-3">
                <p className="font-mono font-bold text-sm mb-1">Comprehensive Legal Report</p>
                <p className="text-xs text-muted-foreground">
                  Full evidence documentation with statistics, key findings, and sample records. 
                  Best for attorney review and case documentation.
                </p>
              </div>
              <Button
                onClick={() => generatePDFMutation.mutate('comprehensive')}
                disabled={generatePDFMutation.isPending}
                size="sm"
                className="w-full"
                data-testid="button-download-comprehensive-pdf"
              >
                <Download className="w-4 h-4 mr-2" />
                {generatePDFMutation.isPending ? "GENERATING..." : "DOWNLOAD COMPREHENSIVE PDF"}
              </Button>
            </Card>

            <Card className="p-4 border border-card-border">
              <div className="mb-3">
                <p className="font-mono font-bold text-sm mb-1">Executive Summary</p>
                <p className="text-xs text-muted-foreground">
                  Concise overview of evidence strength and actionability. 
                  Best for quick advocacy outreach and initial consultations.
                </p>
              </div>
              <Button
                onClick={() => generatePDFMutation.mutate('summary')}
                disabled={generatePDFMutation.isPending}
                variant="outline"
                size="sm"
                className="w-full"
                data-testid="button-download-summary-pdf"
              >
                <Download className="w-4 h-4 mr-2" />
                {generatePDFMutation.isPending ? "GENERATING..." : "DOWNLOAD SUMMARY PDF"}
              </Button>
            </Card>
          </div>
        </div>

        {/* Evidence Packets Section */}
        <h3 className="text-xs font-mono font-bold mb-3 text-muted-foreground uppercase flex items-center justify-between">
          <span>DATA PACKETS (JSON FORMAT)</span>
          <div className="flex gap-2">
            <Button
              onClick={() => generatePacketMutation.mutate("full")}
              disabled={generatePacketMutation.isPending}
              size="sm"
              variant="outline"
              data-testid="button-generate-full-packet"
            >
              <FileText className="w-4 h-4 mr-2" />
              FULL
            </Button>
            <Button
              onClick={() => generatePacketMutation.mutate("actionable")}
              disabled={generatePacketMutation.isPending}
              variant="outline"
              size="sm"
              data-testid="button-generate-actionable-packet"
            >
              <Shield className="w-4 h-4 mr-2" />
              ACTIONABLE
            </Button>
          </div>
        </h3>

        <div className="space-y-2">
          {packets.length > 0 ? (
            packets.map((packet) => (
              <Card
                key={packet.id}
                className="p-4 border border-card-border hover-elevate"
                data-testid={`packet-${packet.id}`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="font-mono font-bold text-sm">{packet.name}</p>
                    <p className="text-xs text-muted-foreground mt-1">{packet.description}</p>
                    <div className="flex gap-2 mt-2">
                      <Badge variant="outline" className="text-xs font-mono">
                        {packet.evidenceCount} ITEMS
                      </Badge>
                      <Badge variant="outline" className="text-xs font-mono">
                        {new Date(packet.createdAt).toLocaleDateString()}
                      </Badge>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" data-testid={`button-download-${packet.id}`}>
                    <Download className="w-4 h-4" />
                  </Button>
                </div>
              </Card>
            ))
          ) : (
            <div className="text-center py-8">
              <FileText className="w-12 h-12 mx-auto mb-3 text-muted-foreground opacity-50" />
              <p className="text-sm text-muted-foreground font-mono">
                No evidence packets yet. Generate one above to get started.
              </p>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
