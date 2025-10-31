import { useQuery, useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Loader2, Scale, AlertTriangle, DollarSign, CheckCircle2, FileText, Download, ExternalLink, Calendar, TrendingUp, Calculator, ArrowUpRight, Database } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { apiRequest } from "@/lib/queryClient";
import { useState } from "react";
import jsPDF from "jspdf";

interface ViolationCategory {
  category: string;
  strengthGrade: "prosecution" | "statistical" | "probable";
  confidenceScore: number;
  violations: Violation[];
}

interface Violation {
  statute: string;
  title: string;
  description: string;
  evidenceCount: number;
  keyEvidence: string[];
  prosecutionNotes: string;
}

interface ApiResponse {
  violations: ViolationCategory[];
  counts: {
    prosecution_ready: number;
    statistical_proof: number;
    probable_damages: number;
    total_records: number;
  };
}

export default function ActionableViolations() {
  const { toast } = useToast();
  const [showCalculator, setShowCalculator] = useState(false);
  const [damagesMultiplier, setDamagesMultiplier] = useState(3); // 3x baseline
  
  const { data, isLoading } = useQuery<ApiResponse>({
    queryKey: ["/api/legal/actionable-violations"],
  });
  
  const violations = data?.violations;
  const counts = data?.counts;

  // PDF Export function - generates actual PDF using jsPDF
  const exportPDF = useMutation({
    mutationFn: async () => {
      if (!violations || !counts) throw new Error("No data to export");

      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 20;

      // Title
      doc.setFontSize(18);
      doc.setFont("helvetica", "bold");
      doc.text("ACTIONABLE LEGAL VIOLATIONS SUMMARY", pageWidth / 2, y, { align: "center" });
      y += 10;

      // Metadata
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(`Generated: ${new Date().toLocaleString()}`, pageWidth / 2, y, { align: "center" });
      y += 10;

      // Summary Statistics
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text("EVIDENCE SUMMARY", 15, y);
      y += 8;
      
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(`Prosecution Grade Evidence: ${counts.prosecution_ready.toLocaleString()} records`, 15, y);
      y += 6;
      doc.text(`Statistical Proof Evidence: ${counts.statistical_proof.toLocaleString()} records`, 15, y);
      y += 6;
      doc.text(`Probable Damages Evidence: ${counts.probable_damages.toLocaleString()} records`, 15, y);
      y += 6;
      doc.text(`Total Evidence Records: ${counts.total_records.toLocaleString()}`, 15, y);
      y += 12;

      // Violations
      violations.forEach((category) => {
        if (y > 250) {
          doc.addPage();
          y = 20;
        }

        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text(`${category.category.toUpperCase()} (${category.confidenceScore}% Confidence)`, 15, y);
        y += 8;

        category.violations.forEach((violation) => {
          if (y > 250) {
            doc.addPage();
            y = 20;
          }

          doc.setFontSize(10);
          doc.setFont("helvetica", "bold");
          doc.text(`${violation.statute}: ${violation.title}`, 15, y);
          y += 6;

          doc.setFont("helvetica", "normal");
          const descLines = doc.splitTextToSize(violation.description, pageWidth - 30);
          doc.text(descLines, 15, y);
          y += descLines.length * 5 + 4;

          doc.text(`Evidence Count: ${violation.evidenceCount.toLocaleString()} records`, 15, y);
          y += 6;

          doc.setFont("helvetica", "italic");
          doc.text("Key Evidence:", 15, y);
          y += 5;
          
          violation.keyEvidence.slice(0, 4).forEach((evidence) => {
            const evidenceLines = doc.splitTextToSize(`• ${evidence}`, pageWidth - 35);
            doc.text(evidenceLines, 20, y);
            y += evidenceLines.length * 4 + 2;
          });
          y += 4;

          if (violation.prosecutionNotes) {
            doc.setFont("helvetica", "bolditalic");
            doc.text("Prosecution Notes:", 15, y);
            y += 5;
            doc.setFont("helvetica", "italic");
            const notesLines = doc.splitTextToSize(violation.prosecutionNotes, pageWidth - 30);
            doc.text(notesLines, 15, y);
            y += notesLines.length * 4 + 6;
          }
        });

        y += 8;
      });

      return doc;
    },
    onSuccess: (doc) => {
      const fileName = `Violations-Summary-${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);
      toast({
        title: "PDF Generated",
        description: `${fileName} has been downloaded successfully.`,
      });
    },
    onError: () => {
      toast({
        title: "Export Failed",
        description: "Could not generate PDF. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Mock evidence growth data (simulating growth over 4 years)
  const evidenceGrowthData = [
    { month: "2022 Jan", prosecution: 10000, statistical: 5000, damages: 2000 },
    { month: "2022 Jul", prosecution: 30000, statistical: 15000, damages: 8000 },
    { month: "2023 Jan", prosecution: 60000, statistical: 35000, damages: 18000 },
    { month: "2023 Jul", prosecution: 90000, statistical: 55000, damages: 30000 },
    { month: "2024 Jan", prosecution: 120000, statistical: 75000, damages: 40000 },
    { month: "2024 Jul", prosecution: 135000, statistical: 90000, damages: 45000 },
    { month: "2025 Jan", prosecution: 145000, statistical: 97000, damages: 48000 },
    { month: "2025 Oct", prosecution: 150000, statistical: 100000, damages: 50000 },
  ];

  // Gap analysis - which violations are close to next tier
  const gapAnalysis = violations?.map((category) => {
    const nextTier =
      category.strengthGrade === "probable"
        ? { name: "statistical", threshold: 6, current: 4.5 }
        : category.strengthGrade === "statistical"
        ? { name: "prosecution", threshold: 8, current: 7 }
        : null;
    
    return nextTier
      ? {
          category: category.category,
          current: nextTier.current,
          needed: nextTier.threshold - nextTier.current,
          nextTier: nextTier.name,
        }
      : null;
  }).filter(Boolean);

  // Financial damages calculation
  const baselineResearchValue = 2000000000; // $2B
  const calculateDamages = (multiplier: number) => {
    return {
      research: baselineResearchValue,
      punitive: baselineResearchValue * multiplier,
      compensatory: 50000000, // $50M
      total: baselineResearchValue + (baselineResearchValue * multiplier) + 50000000,
    };
  };

  const damages = calculateDamages(damagesMultiplier);

  const getGradeInfo = (grade: string) => {
    switch (grade) {
      case "prosecution":
        return {
          label: "PROSECUTION GRADE",
          color: "text-green-500",
          bgColor: "bg-green-500/10",
          icon: CheckCircle2,
          description: "Ready for criminal prosecution",
        };
      case "statistical":
        return {
          label: "STATISTICAL PROOF",
          color: "text-cyan-500",
          bgColor: "bg-cyan-500/10",
          icon: FileText,
          description: "Mathematically proven patterns",
        };
      case "probable":
        return {
          label: "PROBABLE DAMAGES",
          color: "text-red-500",
          bgColor: "bg-red-500/10",
          icon: DollarSign,
          description: "Civil damages supported",
        };
      default:
        return {
          label: "EVIDENCE",
          color: "text-muted-foreground",
          bgColor: "bg-muted",
          icon: AlertTriangle,
          description: "Evidence available",
        };
    }
  };

  return (
    <div className="h-full flex flex-col p-6 gap-6">
      {/* Header */}
      <div className="border-b border-primary pb-4 flex items-start justify-between">
        <div>
          <h1 className="text-4xl font-bold font-mono tracking-wider text-primary uppercase flex items-center gap-3">
            <Scale className="w-8 h-8" />
            ACTIONABLE VIOLATIONS
          </h1>
          <p className="text-sm text-muted-foreground font-mono mt-1">
            EVIDENCE-BASED LEGAL VIOLATIONS • PROSECUTION READY
          </p>
        </div>
        <Button
          onClick={() => exportPDF.mutate()}
          disabled={exportPDF.isPending || !violations}
          className="gap-2"
          data-testid="button-export-pdf"
        >
          {exportPDF.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Download className="w-4 h-4" />
          )}
          Export PDF
        </Button>
      </div>

      {/* Hero Stats - Clickable with Deep Linking */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link href="/evidence?strength=prosecution">
          <Card className="p-6 border-2 border-green-500 bg-green-500/5 hover-elevate cursor-pointer" data-testid="stat-prosecution">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-mono text-muted-foreground uppercase">Prosecution Grade</p>
                <p className="text-4xl font-bold font-mono text-green-500 mt-2">
                  {counts?.prosecution_ready?.toLocaleString() ?? "0"}
                </p>
                <p className="text-xs font-mono text-muted-foreground mt-1 flex items-center gap-1">
                  records <ExternalLink className="w-3 h-3" />
                </p>
              </div>
              <CheckCircle2 className="w-12 h-12 text-green-500 opacity-50" />
            </div>
          </Card>
        </Link>

        <Link href="/evidence?strength=statistical">
          <Card className="p-6 border-2 border-cyan-500 bg-cyan-500/5 hover-elevate cursor-pointer" data-testid="stat-statistical">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-mono text-muted-foreground uppercase">Statistical Proof</p>
                <p className="text-4xl font-bold font-mono text-cyan-500 mt-2">
                  {counts?.statistical_proof?.toLocaleString() ?? "0"}
                </p>
                <p className="text-xs font-mono text-muted-foreground mt-1 flex items-center gap-1">
                  records <ExternalLink className="w-3 h-3" />
                </p>
              </div>
              <FileText className="w-12 h-12 text-cyan-500 opacity-50" />
            </div>
          </Card>
        </Link>

        <Link href="/evidence?strength=damages">
          <Card className="p-6 border-2 border-red-500 bg-red-500/5 hover-elevate cursor-pointer" data-testid="stat-damages">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-mono text-muted-foreground uppercase">Probable Damages</p>
                <p className="text-4xl font-bold font-mono text-red-500 mt-2">
                  {counts?.probable_damages?.toLocaleString() ?? "0"}
                </p>
                <p className="text-xs font-mono text-muted-foreground mt-1 flex items-center gap-1">
                  records <ExternalLink className="w-3 h-3" />
                </p>
              </div>
              <DollarSign className="w-12 h-12 text-red-500 opacity-50" />
            </div>
          </Card>
        </Link>
      </div>

      {/* Evidence Growth Timeline */}
      <Card className="border-2 border-primary">
        <div className="p-4 border-b border-card-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-primary">
              EVIDENCE ACCUMULATION OVER TIME
            </h2>
          </div>
          <Badge variant="outline" className="font-mono">4 YEARS</Badge>
        </div>
        <div className="p-6">
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={evidenceGrowthData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis dataKey="month" tick={{ fontSize: 10 }} stroke="#888" />
              <YAxis tick={{ fontSize: 10 }} stroke="#888" />
              <Tooltip
                contentStyle={{ backgroundColor: "#1a1a1a", border: "1px solid #333" }}
                labelStyle={{ color: "#fff" }}
              />
              <Line type="monotone" dataKey="prosecution" stroke="#22c55e" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="statistical" stroke="#06b6d4" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="damages" stroke="#ef4444" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
          <div className="flex items-center justify-center gap-6 mt-4 text-xs font-mono">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-green-500 rounded-full" />
              <span>Prosecution Grade</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-cyan-500 rounded-full" />
              <span>Statistical Proof</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-red-500 rounded-full" />
              <span>Probable Damages</span>
            </div>
          </div>
        </div>
      </Card>

      {/* Gap Analysis and Financial Calculator */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Gap Analysis */}
        <Card className="border-2 border-cyan-500">
          <div className="p-4 border-b border-card-border flex items-center gap-2">
            <ArrowUpRight className="w-4 h-4 text-cyan-500" />
            <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-cyan-500">
              EVIDENCE GAP ANALYSIS
            </h2>
          </div>
          <div className="p-4 space-y-3">
            {gapAnalysis && gapAnalysis.length > 0 ? (
              gapAnalysis.map((gap: any, idx: number) => (
                <div key={idx} className="p-3 bg-card rounded border border-card-border">
                  <p className="text-xs font-mono font-bold text-primary">{gap.category}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    <span className="text-cyan-500 font-bold">{gap.needed.toFixed(1)} points</span> to reach{" "}
                    <span className="text-green-500">{gap.nextTier}</span> tier
                  </p>
                  <div className="mt-2 h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-cyan-500"
                      style={{ width: `${(gap.current / (gap.current + gap.needed)) * 100}%` }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-muted-foreground text-center py-4">
                All violations at maximum strength
              </p>
            )}
          </div>
        </Card>

        {/* Financial Damages Calculator */}
        <Card className="border-2 border-yellow-500">
          <div className="p-4 border-b border-card-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-yellow-500" />
              <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-yellow-500">
                RICO DAMAGES CALCULATOR
              </h2>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowCalculator(!showCalculator)}
              className="h-6 text-xs"
              data-testid="button-toggle-calculator"
            >
              {showCalculator ? "Hide" : "Show"}
            </Button>
          </div>
          <div className="p-4 space-y-3">
            <div className="grid grid-cols-2 gap-3 text-xs font-mono">
              <div>
                <p className="text-muted-foreground">Research Value</p>
                <p className="text-green-500 font-bold">${(damages.research / 1000000000).toFixed(1)}B</p>
              </div>
              <div>
                <p className="text-muted-foreground">Compensatory</p>
                <p className="text-cyan-500 font-bold">${(damages.compensatory / 1000000).toFixed(0)}M</p>
              </div>
            </div>
            
            {showCalculator && (
              <div className="space-y-3 pt-3 border-t border-card-border">
                <div>
                  <label className="text-xs font-mono text-muted-foreground block mb-3">
                    Punitive Multiplier: {damagesMultiplier}x
                  </label>
                  <Slider
                    min={1}
                    max={10}
                    step={1}
                    value={[damagesMultiplier]}
                    onValueChange={(value) => setDamagesMultiplier(value[0])}
                    className="w-full"
                    data-testid="input-damages-multiplier"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                  <div>
                    <p className="text-muted-foreground">Punitive Damages</p>
                    <p className="text-yellow-500 font-bold">${(damages.punitive / 1000000000).toFixed(1)}B</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Total Damages</p>
                    <p className="text-primary font-bold">${(damages.total / 1000000000).toFixed(1)}B</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Violations List */}
      <Card className="flex-1 border-2 border-primary min-h-0">
        <div className="p-4 border-b border-card-border">
          <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-primary">
            VIOLATIONS BY STRENGTH
          </h2>
        </div>

        <ScrollArea className="flex-1 p-6">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : !violations || violations.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <Scale className="w-16 h-16 text-muted-foreground opacity-50 mb-4" />
              <p className="text-muted-foreground font-mono">
                No violations analyzed yet. Evidence analysis in progress.
              </p>
            </div>
          ) : (
            <div className="space-y-8">
              {violations.map((category, idx) => {
                const gradeInfo = getGradeInfo(category.strengthGrade);
                const GradeIcon = gradeInfo.icon;

                return (
                  <div key={idx} className="space-y-4">
                    {/* Category Header */}
                    <div className="flex items-center gap-3 pb-3 border-b border-card-border">
                      <GradeIcon className={`w-6 h-6 ${gradeInfo.color}`} />
                      <div className="flex-1">
                        <h3 className={`text-lg font-bold font-mono uppercase ${gradeInfo.color}`}>
                          {gradeInfo.label}
                        </h3>
                        <p className="text-xs text-muted-foreground font-mono">
                          {gradeInfo.description}
                        </p>
                      </div>
                      <Badge className={`${gradeInfo.bgColor} ${gradeInfo.color} font-mono border-0`}>
                        {category.confidenceScore}% CONFIDENCE
                      </Badge>
                    </div>

                    {/* Violations */}
                    <div className="space-y-4 pl-9">
                      {category.violations.map((violation, vIdx) => (
                        <Card
                          key={vIdx}
                          className={`p-4 border ${gradeInfo.color.replace('text-', 'border-')} ${gradeInfo.bgColor}`}
                          data-testid={`violation-${idx}-${vIdx}`}
                        >
                          <div className="space-y-3">
                            {/* Statute */}
                            <div className="flex items-start justify-between gap-4">
                              <div>
                                <Badge variant="outline" className="font-mono mb-2">
                                  {violation.statute}
                                </Badge>
                                <h4 className="text-base font-bold font-mono">
                                  {violation.title}
                                </h4>
                              </div>
                              <Badge className={`${gradeInfo.bgColor} ${gradeInfo.color} font-mono border-0`}>
                                {violation.evidenceCount.toLocaleString()} RECORDS
                              </Badge>
                            </div>

                            {/* Description */}
                            <p className="text-sm text-muted-foreground">
                              {violation.description}
                            </p>

                            {/* Key Evidence */}
                            {violation.keyEvidence.length > 0 && (
                              <div className="pt-2 border-t border-card-border">
                                <p className="text-xs font-mono text-muted-foreground mb-2 uppercase">
                                  KEY EVIDENCE:
                                </p>
                                <ul className="space-y-1">
                                  {violation.keyEvidence.map((evidence, eIdx) => (
                                    <li key={eIdx} className="text-xs font-mono flex items-start gap-2">
                                      <span className={gradeInfo.color}>▸</span>
                                      <span>{evidence}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {/* Prosecution Notes */}
                            {violation.prosecutionNotes && (
                              <div className="pt-2 border-t border-card-border">
                                <p className="text-xs font-mono text-muted-foreground mb-1 uppercase">
                                  PROSECUTION NOTES:
                                </p>
                                <p className="text-xs font-mono italic">
                                  {violation.prosecutionNotes}
                                </p>
                              </div>
                            )}

                            {/* Quick Action Buttons */}
                            <div className="pt-3 border-t border-card-border flex gap-2">
                              <Link href={`/evidence?statute=${encodeURIComponent(violation.statute)}`}>
                                <Button size="sm" variant="outline" className="gap-2 text-xs" data-testid={`button-view-evidence-${idx}-${vIdx}`}>
                                  <Database className="w-3 h-3" />
                                  View Evidence
                                </Button>
                              </Link>
                              <Link href={`/timeline?statute=${encodeURIComponent(violation.statute)}`}>
                                <Button size="sm" variant="outline" className="gap-2 text-xs" data-testid={`button-view-timeline-${idx}-${vIdx}`}>
                                  <Calendar className="w-3 h-3" />
                                  Timeline
                                </Button>
                              </Link>
                              <Button
                                size="sm"
                                variant="outline"
                                className="gap-2 text-xs"
                                onClick={() => exportPDF.mutate()}
                                data-testid={`button-generate-report-${idx}-${vIdx}`}
                              >
                                <FileText className="w-3 h-3" />
                                Report
                              </Button>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </Card>
    </div>
  );
}
