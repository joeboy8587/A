import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Scale, AlertTriangle, DollarSign, CheckCircle2, FileText } from "lucide-react";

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
  const { data, isLoading } = useQuery<ApiResponse>({
    queryKey: ["/api/legal/actionable-violations"],
  });
  
  const violations = data?.violations;
  const counts = data?.counts;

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
      <div className="border-b border-primary pb-4">
        <h1 className="text-4xl font-bold font-mono tracking-wider text-primary uppercase flex items-center gap-3">
          <Scale className="w-8 h-8" />
          ACTIONABLE VIOLATIONS
        </h1>
        <p className="text-sm text-muted-foreground font-mono mt-1">
          EVIDENCE-BASED LEGAL VIOLATIONS • PROSECUTION READY
        </p>
      </div>

      {/* Hero Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-6 border-2 border-green-500 bg-green-500/5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-mono text-muted-foreground uppercase">Prosecution Grade</p>
              <p className="text-4xl font-bold font-mono text-green-500 mt-2">
                {counts?.prosecution_ready?.toLocaleString() ?? "0"}
              </p>
              <p className="text-xs font-mono text-muted-foreground mt-1">records</p>
            </div>
            <CheckCircle2 className="w-12 h-12 text-green-500 opacity-50" />
          </div>
        </Card>

        <Card className="p-6 border-2 border-cyan-500 bg-cyan-500/5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-mono text-muted-foreground uppercase">Statistical Proof</p>
              <p className="text-4xl font-bold font-mono text-cyan-500 mt-2">
                {counts?.statistical_proof?.toLocaleString() ?? "0"}
              </p>
              <p className="text-xs font-mono text-muted-foreground mt-1">records</p>
            </div>
            <FileText className="w-12 h-12 text-cyan-500 opacity-50" />
          </div>
        </Card>

        <Card className="p-6 border-2 border-red-500 bg-red-500/5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-mono text-muted-foreground uppercase">Probable Damages</p>
              <p className="text-4xl font-bold font-mono text-red-500 mt-2">
                {counts?.probable_damages?.toLocaleString() ?? "0"}
              </p>
              <p className="text-xs font-mono text-muted-foreground mt-1">records</p>
            </div>
            <DollarSign className="w-12 h-12 text-red-500 opacity-50" />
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
