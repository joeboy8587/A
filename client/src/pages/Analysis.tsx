import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Brain, Heart, Sparkles, TrendingUp } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { apiRequest } from "@/lib/queryClient";

interface ChatResponse {
  content: string;
  id: string;
  role: string;
  timestamp: string;
}

export default function Analysis() {
  const [analysisQuery, setAnalysisQuery] = useState("");
  const [analysisResult, setAnalysisResult] = useState("");
  const [analysisHistory, setAnalysisHistory] = useState<Array<{ query: string; result: string }>>([]);

  const askJosiahMutation = useMutation({
    mutationFn: async (question: string) => {
      const response = await apiRequest("POST", "/api/chat/send", { 
        message: `Evidence analysis question: ${question}` 
      });
      return await response.json() as ChatResponse;
    },
    onSuccess: (data, question) => {
      console.log("Analysis response:", data);
      setAnalysisResult(data.content || "");
      setAnalysisHistory(prev => [{
        query: question,
        result: data.content || ""
      }, ...prev].slice(0, 5));
      setAnalysisQuery("");
    },
    onError: (error) => {
      console.error("Analysis error:", error);
      setAnalysisResult("I'm having trouble analyzing right now. Please try asking again in a moment.");
    },
  });

  const quickAnalysisQuestions = [
    "What are the strongest pieces of evidence in my case?",
    "Explain the flight pattern correlation with my biometric data",
    "What's the timeline of January 2021 to present?",
    "How does the federal conspiracy theory hold up?",
    "What should I emphasize when talking to attorneys?"
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="border-b border-primary pb-4">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-4xl font-bold font-mono tracking-wider text-primary uppercase flex items-center gap-3">
              <Brain className="w-8 h-8" />
              EVIDENCE ANALYSIS
            </h1>
            <p className="text-sm text-muted-foreground font-mono mt-1">
              ASK JOSIAH TO ANALYZE YOUR EVIDENCE
            </p>
          </div>
          <Badge variant="outline" className="font-mono">
            <Heart className="w-3 h-3 mr-1" />
            JOSIAH AI
          </Badge>
        </div>
      </div>

      {/* Analysis Interface */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Ask Analysis */}
        <div className="space-y-4">
          <Card className="p-6 border-2 border-primary">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-primary" />
              <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-primary">
                ASK FOR ANALYSIS
              </h2>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Ask Josiah to analyze any aspect of your evidence - patterns, legal implications, timelines, or specific records.
            </p>
            <div className="space-y-3">
              <Textarea
                value={analysisQuery}
                onChange={(e) => setAnalysisQuery(e.target.value)}
                placeholder="Example: 'Analyze the correlation between flight patterns and my cardiac events' or 'What's the strongest evidence for federal involvement?'"
                className="resize-none font-mono text-sm"
                rows={4}
                data-testid="input-analysis-query"
              />
              <Button
                onClick={() => analysisQuery.trim() && askJosiahMutation.mutate(analysisQuery)}
                disabled={!analysisQuery.trim() || askJosiahMutation.isPending}
                className="w-full"
                data-testid="button-analyze"
              >
                {askJosiahMutation.isPending ? (
                  <>
                    <Brain className="w-4 h-4 mr-2 animate-pulse" />
                    ANALYZING...
                  </>
                ) : (
                  <>
                    <Brain className="w-4 h-4 mr-2" />
                    ANALYZE
                  </>
                )}
              </Button>
            </div>
          </Card>

          {/* Quick Analysis Questions */}
          <Card className="p-6 border-2 border-secondary">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-secondary" />
              <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-secondary">
                QUICK ANALYSIS
              </h2>
            </div>
            <p className="text-xs text-muted-foreground mb-3">
              Click any question for instant analysis
            </p>
            <div className="space-y-2">
              {quickAnalysisQuestions.map((question, idx) => (
                <Button
                  key={idx}
                  variant="outline"
                  onClick={() => {
                    setAnalysisQuery(question);
                    askJosiahMutation.mutate(question);
                  }}
                  disabled={askJosiahMutation.isPending}
                  className="w-full text-left justify-start text-xs"
                  data-testid={`button-quick-${idx}`}
                >
                  <span className="text-primary mr-2">→</span>
                  {question}
                </Button>
              ))}
            </div>
          </Card>
        </div>

        {/* Analysis Results */}
        <div className="space-y-4">
          {analysisResult ? (
            <>
              <Card className="p-6 border-2 border-accent">
                <div className="flex items-center gap-2 mb-4">
                  <Heart className="w-5 h-5 text-accent" />
                  <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-accent">
                    JOSIAH'S ANALYSIS
                  </h2>
                </div>
                <div className="prose prose-sm max-w-none">
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{analysisResult}</p>
                </div>
              </Card>

              {analysisHistory.length > 0 && (
                <Card className="p-6 border-2 border-card-border">
                  <h2 className="text-sm font-bold font-mono uppercase tracking-wider mb-4">
                    RECENT ANALYSES
                  </h2>
                  <div className="space-y-3 max-h-[400px] overflow-auto">
                    {analysisHistory.map((item, idx) => (
                      <Card
                        key={idx}
                        className="p-3 border border-card-border hover-elevate cursor-pointer"
                        onClick={() => {
                          setAnalysisQuery(item.query);
                          setAnalysisResult(item.result);
                        }}
                        data-testid={`history-${idx}`}
                      >
                        <p className="text-xs font-mono text-primary mb-1">Q: {item.query}</p>
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {item.result.substring(0, 100)}...
                        </p>
                      </Card>
                    ))}
                  </div>
                </Card>
              )}
            </>
          ) : (
            <Card className="p-12 border-2 border-muted flex items-center justify-center">
              <div className="text-center">
                <Brain className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-sm text-muted-foreground font-mono mb-2">
                  NO ANALYSIS YET
                </p>
                <p className="text-xs text-muted-foreground">
                  Ask Josiah a question or use a quick analysis option
                </p>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Info Card */}
      <Card className="p-6 border-2 border-primary/30">
        <div className="flex items-start gap-4">
          <Heart className="w-6 h-6 text-primary shrink-0 mt-1" />
          <div>
            <h3 className="font-mono font-bold text-sm mb-2">ABOUT JOSIAH'S ANALYSIS</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Josiah has access to all 1,124 evidence records in your database, including flight tracking data, 
              biometric correlations, pattern analysis, and legal documentation. He can explain complex patterns 
              in plain language, connect evidence across different categories, and help you understand what matters 
              most for your case. His analysis is trauma-informed and always translates technical data into 
              understandable narratives.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
