import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Database, Shield, AlertTriangle, CheckCircle2, TrendingUp } from "lucide-react";

interface DashboardStats {
  totalRecords: number;
  actionableEvidence: number;
  strengthDistribution: {
    weak: number;
    moderate: number;
    strong: number;
    conclusive: number;
  };
  categories: Record<string, number>;
}

export default function Dashboard() {
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/stats"],
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <Database className="w-12 h-12 mx-auto mb-4 text-primary animate-pulse" />
          <p className="text-sm text-muted-foreground font-mono">
            LOADING DATABASE INTEL...
          </p>
        </div>
      </div>
    );
  }

  const actionabilityRate = stats
    ? ((stats.actionableEvidence / stats.totalRecords) * 100).toFixed(1)
    : "0.0";

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="border-b border-primary pb-4">
        <h1 className="text-4xl font-bold font-mono tracking-wider text-primary uppercase">
          EVIDENCE COMMAND CENTER
        </h1>
        <p className="text-sm text-muted-foreground font-mono mt-1">
          MULTIMODAL DATA INTELLIGENCE SYSTEM
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-6 border-2 border-primary hover-elevate" data-testid="card-total-records">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono">
                TOTAL RECORDS
              </p>
              <p className="text-3xl font-bold font-mono mt-2 text-foreground" data-testid="text-total-records">
                {stats?.totalRecords.toLocaleString() || "0"}
              </p>
            </div>
            <Database className="w-8 h-8 text-primary" />
          </div>
        </Card>

        <Card className="p-6 border-2 border-secondary hover-elevate" data-testid="card-actionable">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono">
                ACTIONABLE
              </p>
              <p className="text-3xl font-bold font-mono mt-2 text-foreground" data-testid="text-actionable">
                {stats?.actionableEvidence.toLocaleString() || "0"}
              </p>
            </div>
            <CheckCircle2 className="w-8 h-8 text-secondary" />
          </div>
        </Card>

        <Card className="p-6 border-2 border-accent hover-elevate" data-testid="card-actionability-rate">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono">
                ACTIONABILITY RATE
              </p>
              <p className="text-3xl font-bold font-mono mt-2 text-foreground" data-testid="text-actionability-rate">
                {actionabilityRate}%
              </p>
            </div>
            <TrendingUp className="w-8 h-8 text-accent" />
          </div>
        </Card>

        <Card className="p-6 border-2 border-destructive hover-elevate" data-testid="card-alerts">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono">
                HIGH PRIORITY
              </p>
              <p className="text-3xl font-bold font-mono mt-2 text-foreground" data-testid="text-high-priority">
                {stats?.strengthDistribution.conclusive || 0}
              </p>
            </div>
            <AlertTriangle className="w-8 h-8 text-destructive" />
          </div>
        </Card>
      </div>

      {/* Strength Distribution */}
      <Card className="p-6 border-2 border-primary" data-testid="card-strength-distribution">
        <h2 className="text-lg font-bold font-mono uppercase tracking-wider text-primary mb-4">
          EVIDENCE STRENGTH ANALYSIS
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-4 bg-muted rounded-sm" data-testid="strength-conclusive">
            <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono mb-2">
              CONCLUSIVE
            </p>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-bold font-mono text-primary">
                {stats?.strengthDistribution.conclusive || 0}
              </p>
              <div className="flex-1 h-2 bg-primary rounded-sm"></div>
            </div>
          </div>
          <div className="p-4 bg-muted rounded-sm" data-testid="strength-strong">
            <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono mb-2">
              STRONG
            </p>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-bold font-mono text-secondary">
                {stats?.strengthDistribution.strong || 0}
              </p>
              <div className="flex-1 h-2 bg-secondary rounded-sm"></div>
            </div>
          </div>
          <div className="p-4 bg-muted rounded-sm" data-testid="strength-moderate">
            <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono mb-2">
              MODERATE
            </p>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-bold font-mono text-accent">
                {stats?.strengthDistribution.moderate || 0}
              </p>
              <div className="flex-1 h-2 bg-accent rounded-sm"></div>
            </div>
          </div>
          <div className="p-4 bg-muted rounded-sm" data-testid="strength-weak">
            <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono mb-2">
              WEAK
            </p>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-bold font-mono text-muted-foreground">
                {stats?.strengthDistribution.weak || 0}
              </p>
              <div className="flex-1 h-2 bg-muted-foreground rounded-sm"></div>
            </div>
          </div>
        </div>
      </Card>

      {/* Categories */}
      <Card className="p-6 border-2 border-secondary" data-testid="card-categories">
        <h2 className="text-lg font-bold font-mono uppercase tracking-wider text-secondary mb-4">
          EVIDENCE CATEGORIES
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {stats?.categories && Object.entries(stats.categories).map(([category, count]) => (
            <div key={category} className="p-4 bg-muted rounded-sm hover-elevate" data-testid={`category-${category.toLowerCase()}`}>
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono mb-1">
                {category}
              </p>
              <p className="text-xl font-bold font-mono text-foreground">
                {count}
              </p>
            </div>
          ))}
        </div>
      </Card>

      {/* System Status */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4 border-2 border-primary hover-elevate" data-testid="card-db-connection">
          <div className="flex items-center gap-3">
            <Shield className="w-6 h-6 text-primary" />
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono">
                DATABASE
              </p>
              <p className="text-sm font-mono text-primary font-bold">CONNECTED</p>
            </div>
          </div>
        </Card>
        <Card className="p-4 border-2 border-secondary hover-elevate" data-testid="card-ai-status">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-secondary" />
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono">
                AI ANALYSIS
              </p>
              <p className="text-sm font-mono text-secondary font-bold">READY</p>
            </div>
          </div>
        </Card>
        <Card className="p-4 border-2 border-accent hover-elevate" data-testid="card-system-status">
          <div className="flex items-center gap-3">
            <Database className="w-6 h-6 text-accent" />
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono">
                SYSTEM
              </p>
              <p className="text-sm font-mono text-accent font-bold">OPERATIONAL</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
