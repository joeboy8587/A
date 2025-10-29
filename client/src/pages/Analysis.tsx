import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {  Brain, AlertCircle, CheckCircle2, XCircle, Sparkles, Download } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface AnalysisResult {
  id: string;
  recordId: string;
  analysisType: string;
  confidence: number;
  findings: {
    summary: string;
    legalImplications: string[];
    provability: string;
    recommendations: string[];
  };
  strengthIndicator: number;
  provable: boolean;
  analyzedAt: string;
}

export default function Analysis() {
  const [selectedAnalysis, setSelectedAnalysis] = useState<AnalysisResult | null>(null);

  const { data: analyses, isLoading } = useQuery<AnalysisResult[]>({
    queryKey: ["/api/analyses"],
  });

  const analyzeAllMutation = useMutation({
    mutationFn: async () => {
      return apiRequest<{ message: string; analyzed: number }>("POST", "/api/analyze-all", {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/analyses"] });
    },
  });

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return "text-primary";
    if (confidence >= 60) return "text-secondary";
    if (confidence >= 40) return "text-accent";
    return "text-muted-foreground";
  };

  const getProvabilityIcon = (provable: boolean) => {
    return provable ? (
      <CheckCircle2 className="w-5 h-5 text-primary" />
    ) : (
      <XCircle className="w-5 h-5 text-destructive" />
    );
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="border-b border-primary pb-4 flex items-start justify-between">
        <div>
          <h1 className="text-4xl font-bold font-mono tracking-wider text-primary uppercase">
            LEGAL ANALYSIS
          </h1>
          <p className="text-sm text-muted-foreground font-mono mt-1">
            AI-POWERED ACTIONABILITY ASSESSMENT
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => analyzeAllMutation.mutate()}
            disabled={analyzeAllMutation.isPending}
            data-testid="button-analyze-all"
          >
            <Brain className="w-4 h-4 mr-2" />
            ANALYZE ALL
          </Button>
          <Button variant="outline" data-testid="button-export-analysis">
            <Download className="w-4 h-4 mr-2" />
            EXPORT
          </Button>
        </div>
      </div>

      {/* Analysis Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Analysis List */}
        <div className="space-y-4">
          <Card className="p-4 border-2 border-primary">
            <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-primary mb-4">
              RECENT ANALYSES
            </h2>
            {isLoading ? (
              <div className="text-center py-8">
                <p className="text-sm text-muted-foreground font-mono">LOADING...</p>
              </div>
            ) : analyses && analyses.length > 0 ? (
              <div className="space-y-2 max-h-[600px] overflow-auto">
                {analyses.map((analysis) => (
                  <Card
                    key={analysis.id}
                    className={`p-4 border cursor-pointer hover-elevate active-elevate-2 ${
                      selectedAnalysis?.id === analysis.id
                        ? "border-primary"
                        : "border-card-border"
                    }`}
                    onClick={() => setSelectedAnalysis(analysis)}
                    data-testid={`analysis-${analysis.id}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          {getProvabilityIcon(analysis.provable)}
                          <Badge variant="outline" className="font-mono text-xs">
                            {analysis.analysisType}
                          </Badge>
                          <Badge
                            variant="outline"
                            className={`font-mono text-xs ${getConfidenceColor(analysis.confidence)}`}
                          >
                            {analysis.confidence}% CONF
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground font-mono">
                          {new Date(analysis.analyzedAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <AlertCircle className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-sm text-muted-foreground font-mono">
                  NO ANALYSES YET
                </p>
                <Button
                  onClick={() => analyzeAllMutation.mutate()}
                  className="mt-4"
                  data-testid="button-start-analysis"
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  START ANALYSIS
                </Button>
              </div>
            )}
          </Card>
        </div>

        {/* Analysis Details */}
        <div className="space-y-4">
          {selectedAnalysis ? (
            <>
              <Card className="p-6 border-2 border-secondary">
                <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-secondary mb-4">
                  ANALYSIS DETAILS
                </h2>
                <div className="space-y-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono mb-2">
                      PROVABILITY
                    </p>
                    <div className="flex items-center gap-2">
                      {getProvabilityIcon(selectedAnalysis.provable)}
                      <span className="font-mono text-sm font-bold">
                        {selectedAnalysis.provable ? "PROVABLE" : "INSUFFICIENT EVIDENCE"}
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono mb-2">
                      CONFIDENCE SCORE
                    </p>
                    <div className="flex items-center gap-4">
                      <div className="flex-1 h-2 bg-muted rounded-sm overflow-hidden">
                        <div
                          className="h-full bg-primary"
                          style={{ width: `${selectedAnalysis.confidence}%` }}
                        />
                      </div>
                      <span className={`font-mono text-lg font-bold ${getConfidenceColor(selectedAnalysis.confidence)}`}>
                        {selectedAnalysis.confidence}%
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono mb-2">
                      STRENGTH INDICATOR
                    </p>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((level) => (
                        <div
                          key={level}
                          className={`flex-1 h-2 rounded-sm ${
                            level <= selectedAnalysis.strengthIndicator
                              ? "bg-primary"
                              : "bg-muted"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="p-6 border-2 border-accent">
                <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-accent mb-4">
                  FINDINGS
                </h2>
                <div className="space-y-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono mb-2">
                      SUMMARY
                    </p>
                    <p className="text-sm font-mono text-foreground">
                      {selectedAnalysis.findings.summary}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono mb-2">
                      LEGAL IMPLICATIONS
                    </p>
                    <ul className="space-y-1">
                      {selectedAnalysis.findings.legalImplications.map((implication, idx) => (
                        <li key={idx} className="text-sm font-mono text-foreground flex items-start gap-2">
                          <span className="text-primary">•</span>
                          <span>{implication}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono mb-2">
                      RECOMMENDATIONS
                    </p>
                    <ul className="space-y-1">
                      {selectedAnalysis.findings.recommendations.map((rec, idx) => (
                        <li key={idx} className="text-sm font-mono text-foreground flex items-start gap-2">
                          <span className="text-secondary">→</span>
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </Card>
            </>
          ) : (
            <Card className="p-12 border-2 border-muted flex items-center justify-center">
              <div className="text-center">
                <Brain className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-sm text-muted-foreground font-mono">
                  SELECT AN ANALYSIS TO VIEW DETAILS
                </p>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Processing State */}
      {analyzeAllMutation.isPending && (
        <Card className="p-6 border-2 border-primary">
          <div className="text-center">
            <Sparkles className="w-12 h-12 mx-auto mb-4 text-primary animate-pulse" />
            <p className="text-sm text-muted-foreground font-mono">
              RUNNING AI ANALYSIS ON EVIDENCE DATABASE...
            </p>
          </div>
        </Card>
      )}
    </div>
  );
}
