import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Upload,
  FileText,
  AlertCircle,
  CheckCircle2,
  TrendingUp,
  Plane,
  Shield,
  MapPin,
  Clock,
  Hash,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface PatternAnalysisResult {
  summary: {
    total_records: number;
    unique_aircraft: number;
    date_range: { start: string; end: string };
    threat_scores: { high: number; medium: number; low: number };
  };
  temporal_patterns: Array<{
    description: string;
    aircraft_count: number;
    time_clusters: Array<{ date: string; count: number }>;
  }>;
  correlations: {
    flight_to_threat: Array<{
      aircraft: string;
      flight_count: number;
      threat_count: number;
      avg_threat_score: number;
      correlation_strength: string;
    }>;
  };
  multi_factor_insights: {
    coordinated_operations: Array<{
      date: string;
      aircraft_involved: string[];
      threat_level: string;
      description: string;
    }>;
    proximity_patterns: Array<{
      location: string;
      frequency: number;
      avg_altitude?: number;
      threat_correlation: number;
    }>;
  };
  forensic_metadata: {
    analysis_timestamp: string;
    data_sources: {
      flight_screenshots: number;
      threat_events: number;
      timeline_events: number;
    };
    data_integrity_hash: string;
  };
}

export default function Import() {
  const { toast } = useToast();
  const [flightFile, setFlightFile] = useState<File | null>(null);
  const [threatFile, setThreatFile] = useState<File | null>(null);
  const [analysis, setAnalysis] = useState<PatternAnalysisResult | null>(null);
  const [importResult, setImportResult] = useState<any>(null);

  // Analyze patterns without importing
  const analyzeMutation = useMutation({
    mutationFn: async () => {
      const flightCsv = flightFile ? await flightFile.text() : undefined;
      const threatJson = threatFile ? await threatFile.text() : undefined;

      const response = await fetch("/api/pattern-analysis", {
        method: "POST",
        body: JSON.stringify({
          flight_csv: flightCsv,
          threat_json: threatJson,
        }),
        headers: { "Content-Type": "application/json" },
      });

      if (!response.ok) {
        throw new Error(`Analysis failed: ${response.statusText}`);
      }

      return response.json();
    },
    onSuccess: (data) => {
      setAnalysis(data.analysis);
      toast({
        title: "Pattern Analysis Complete",
        description: `Analyzed ${data.preview.flight_screenshots_parsed + data.preview.threat_events_parsed} records across ${data.preview.unique_aircraft} aircraft`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Analysis Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Import evidence with duplicate detection
  const importMutation = useMutation({
    mutationFn: async () => {
      const flightCsv = flightFile ? await flightFile.text() : undefined;
      const threatJson = threatFile ? await threatFile.text() : undefined;

      const response = await fetch("/api/import-evidence", {
        method: "POST",
        body: JSON.stringify({
          flight_csv: flightCsv,
          threat_json: threatJson,
        }),
        headers: { "Content-Type": "application/json" },
      });

      if (!response.ok) {
        throw new Error(`Import failed: ${response.statusText}`);
      }

      return response.json();
    },
    onSuccess: (data) => {
      setImportResult(data);
      if (data.pattern_analysis) {
        setAnalysis(data.pattern_analysis);
      }
      toast({
        title: "Import Complete",
        description: `Imported ${data.imported.flight_screenshots + data.imported.threat_events} records, skipped ${data.skipped_duplicates.flight_screenshots + data.skipped_duplicates.threat_events} duplicates`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Import Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleAnalyze = () => {
    if (!flightFile && !threatFile) {
      toast({
        title: "No Files Selected",
        description: "Please select at least one file to analyze",
        variant: "destructive",
      });
      return;
    }
    analyzeMutation.mutate();
  };

  const handleImport = () => {
    if (!flightFile && !threatFile) {
      toast({
        title: "No Files Selected",
        description: "Please select at least one file to import",
        variant: "destructive",
      });
      return;
    }
    importMutation.mutate();
  };

  const getThreatColor = (level: string) => {
    switch (level.toUpperCase()) {
      case "CRITICAL":
        return "text-destructive";
      case "HIGH":
        return "text-orange-500";
      case "MEDIUM":
        return "text-yellow-500";
      default:
        return "text-muted-foreground";
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-mono mb-2 text-primary">Import Evidence</h1>
        <p className="text-muted-foreground">
          Import flight tracking screenshots and threat timeline data with SHA-256 deduplication
        </p>
      </div>

      {/* File Upload Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="w-5 h-5" />
            Upload Evidence Files
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            {/* Flight Screenshots CSV */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Flight Screenshots (CSV)</label>
              <div className="flex gap-2">
                <input
                  type="file"
                  accept=".csv"
                  onChange={(e) => setFlightFile(e.target.files?.[0] || null)}
                  className="flex-1 text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
                  data-testid="input-flight-csv"
                />
              </div>
              {flightFile && (
                <p className="text-xs text-muted-foreground flex items-center gap-2">
                  <FileText className="w-3 h-3" />
                  {flightFile.name} ({(flightFile.size / 1024).toFixed(1)} KB)
                </p>
              )}
            </div>

            {/* Threat Timeline JSON */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Threat Timeline (JSON)</label>
              <div className="flex gap-2">
                <input
                  type="file"
                  accept=".json"
                  onChange={(e) => setThreatFile(e.target.files?.[0] || null)}
                  className="flex-1 text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
                  data-testid="input-threat-json"
                />
              </div>
              {threatFile && (
                <p className="text-xs text-muted-foreground flex items-center gap-2">
                  <FileText className="w-3 h-3" />
                  {threatFile.name} ({(threatFile.size / 1024).toFixed(1)} KB)
                </p>
              )}
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              onClick={handleAnalyze}
              disabled={analyzeMutation.isPending || (!flightFile && !threatFile)}
              variant="outline"
              data-testid="button-analyze"
            >
              <TrendingUp className="w-4 h-4 mr-2" />
              {analyzeMutation.isPending ? "Analyzing..." : "Analyze Patterns"}
            </Button>
            <Button
              onClick={handleImport}
              disabled={importMutation.isPending || (!flightFile && !threatFile)}
              data-testid="button-import"
            >
              <Upload className="w-4 h-4 mr-2" />
              {importMutation.isPending ? "Importing..." : "Import to Database"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Import Result */}
      {importResult && (
        <Alert className={importResult.success ? "border-primary" : "border-destructive"}>
          <AlertCircle className="w-4 h-4" />
          <AlertDescription>
            <div className="space-y-2">
              <div className="font-semibold">
                {importResult.success ? "Import Successful" : "Import Completed with Warnings"}
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3 h-3 text-primary" />
                    <span>
                      Flight Screenshots: {importResult.imported.flight_screenshots} imported
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3 h-3 text-primary" />
                    <span>Threat Events: {importResult.imported.threat_events} imported</span>
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <Hash className="w-3 h-3 text-muted-foreground" />
                    <span>
                      Duplicates Skipped: {importResult.skipped_duplicates.flight_screenshots + importResult.skipped_duplicates.threat_events}
                    </span>
                  </div>
                </div>
              </div>
              {importResult.errors.length > 0 && (
                <div className="mt-2 p-2 bg-destructive/10 rounded">
                  <div className="text-xs text-destructive">
                    {importResult.errors.map((err: string, i: number) => (
                      <div key={i}>{err}</div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Pattern Analysis Results */}
      {analysis && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                Multi-Factor Pattern Analysis
              </span>
              <Badge variant="outline">{analysis.summary.total_records} Records</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="summary" className="space-y-4">
              <TabsList>
                <TabsTrigger value="summary" data-testid="tab-summary">Summary</TabsTrigger>
                <TabsTrigger value="correlations" data-testid="tab-correlations">
                  Correlations
                </TabsTrigger>
                <TabsTrigger value="coordinated" data-testid="tab-coordinated">
                  Coordinated Ops
                </TabsTrigger>
                <TabsTrigger value="proximity" data-testid="tab-proximity">Proximity</TabsTrigger>
              </TabsList>

              {/* Summary Tab */}
              <TabsContent value="summary" className="space-y-4">
                <div className="grid md:grid-cols-3 gap-4">
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-2xl font-bold text-primary">
                        {analysis.summary.unique_aircraft}
                      </div>
                      <div className="text-sm text-muted-foreground">Unique Aircraft</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-2xl font-bold text-primary">
                        {analysis.summary.threat_scores.high}
                      </div>
                      <div className="text-sm text-muted-foreground">High Threat Events</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-2xl font-bold text-primary">
                        {analysis.forensic_metadata.data_sources.flight_screenshots}
                      </div>
                      <div className="text-sm text-muted-foreground">Flight Screenshots</div>
                    </CardContent>
                  </Card>
                </div>

                {/* Date Range */}
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-2 text-sm">
                      <Clock className="w-4 h-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Evidence Timeframe:</span>
                      <span className="font-mono">
                        {new Date(analysis.summary.date_range.start).toLocaleDateString()} →{" "}
                        {new Date(analysis.summary.date_range.end).toLocaleDateString()}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                {/* Temporal Patterns */}
                {analysis.temporal_patterns.map((pattern, i) => (
                  <Card key={i}>
                    <CardHeader>
                      <CardTitle className="text-base">{pattern.description}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {pattern.time_clusters.slice(0, 5).map((cluster, j) => (
                          <div key={j} className="flex items-center justify-between text-sm">
                            <span className="font-mono">{cluster.date}</span>
                            <Badge variant="outline">{cluster.count} aircraft</Badge>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              {/* Correlations Tab */}
              <TabsContent value="correlations" className="space-y-4">
                <div className="space-y-2">
                  {analysis.correlations.flight_to_threat.slice(0, 15).map((corr, i) => (
                    <Card key={i}>
                      <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Plane className="w-4 h-4 text-muted-foreground" />
                            <div>
                              <div className="font-mono font-semibold">{corr.aircraft}</div>
                              <div className="text-xs text-muted-foreground">
                                {corr.flight_count} flights • {corr.threat_count} threats
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <Badge
                              variant={
                                corr.correlation_strength === "CRITICAL"
                                  ? "destructive"
                                  : "secondary"
                              }
                            >
                              {corr.correlation_strength}
                            </Badge>
                            <div className="text-xs text-muted-foreground mt-1">
                              Avg Threat: {corr.avg_threat_score.toFixed(1)}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              {/* Coordinated Operations Tab */}
              <TabsContent value="coordinated" className="space-y-4">
                <div className="space-y-2">
                  {analysis.multi_factor_insights.coordinated_operations.slice(0, 10).map((op, i) => (
                    <Card key={i}>
                      <CardContent className="pt-6">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-sm">{op.date}</span>
                            <Badge
                              variant={op.threat_level === "CRITICAL" ? "destructive" : "secondary"}
                              className={getThreatColor(op.threat_level)}
                            >
                              {op.threat_level}
                            </Badge>
                          </div>
                          <div className="text-sm">{op.description}</div>
                          <div className="flex flex-wrap gap-1">
                            {op.aircraft_involved.map((aircraft, j) => (
                              <Badge key={j} variant="outline" className="text-xs">
                                {aircraft}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              {/* Proximity Patterns Tab */}
              <TabsContent value="proximity" className="space-y-4">
                <div className="space-y-2">
                  {analysis.multi_factor_insights.proximity_patterns.slice(0, 10).map((pattern, i) => (
                    <Card key={i}>
                      <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <MapPin className="w-4 h-4 text-muted-foreground" />
                            <div>
                              <div className="font-semibold">{pattern.location}</div>
                              <div className="text-xs text-muted-foreground">
                                {pattern.frequency} detections
                                {pattern.avg_altitude && ` • ${pattern.avg_altitude}ft avg`}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-semibold">
                              {pattern.threat_correlation.toFixed(1)}
                            </div>
                            <div className="text-xs text-muted-foreground">Threat Score</div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>
            </Tabs>

            {/* Forensic Metadata */}
            <Card className="mt-4 bg-muted/50">
              <CardContent className="pt-6">
                <div className="grid md:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Shield className="w-3 h-3 text-primary" />
                      <span className="font-semibold">Analysis Timestamp:</span>
                    </div>
                    <div className="font-mono text-muted-foreground">
                      {new Date(analysis.forensic_metadata.analysis_timestamp).toLocaleString()}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Hash className="w-3 h-3 text-primary" />
                      <span className="font-semibold">Data Integrity Hash:</span>
                    </div>
                    <div className="font-mono text-muted-foreground break-all">
                      {analysis.forensic_metadata.data_integrity_hash.substring(0, 32)}...
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
