import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts";
import { TrendingUp, BarChart3, Activity, Target } from "lucide-react";

interface DetailedStats {
  overview: {
    totalRecords: number;
    actionableEvidence: number;
    strengthDistribution: {
      weak: number;
      moderate: number;
      strong: number;
      conclusive: number;
    };
    categories: Record<string, number>;
  };
  trends: {
    timeline: Array<{ month: string; count: number }>;
    peakMonth: string;
    averagePerMonth: number;
  };
  distributions: {
    byType: Record<string, number>;
    byStrength: Record<string, number>;
    byMonth: Record<string, number>;
  };
  correlations: {
    biometricFlightCorrelation: number;
    patternConsistency: number;
    temporalClustering: number;
  };
  insights: string[];
  recommendations: string[];
}

const COLORS = {
  cyan: '#00ffff',
  magenta: '#ff00ff',
  yellow: '#ffff00',
  blue: '#4169e1',
  green: '#32cd32'
};

const STRENGTH_COLORS = {
  conclusive: COLORS.cyan,
  strong: COLORS.blue,
  moderate: COLORS.yellow,
  weak: COLORS.magenta
};

export default function Statistics() {
  const { data: stats, isLoading } = useQuery<DetailedStats>({
    queryKey: ["/api/stats/detailed"],
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <BarChart3 className="w-12 h-12 mx-auto mb-4 text-primary animate-pulse" />
          <p className="text-sm text-muted-foreground font-mono">
            ANALYZING STATISTICS...
          </p>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-sm text-muted-foreground">No statistics available</p>
      </div>
    );
  }

  // Prepare chart data
  const strengthData = Object.entries(stats.overview.strengthDistribution).map(([key, value]) => ({
    name: key.charAt(0).toUpperCase() + key.slice(1),
    value,
    percentage: Math.round((value / stats.overview.totalRecords) * 100)
  }));

  const typeData = Object.entries(stats.distributions.byType).map(([key, value]) => ({
    name: key,
    count: value
  }));

  const timelineData = stats.trends.timeline.slice(-12); // Last 12 months

  const actionabilityRate = Math.round((stats.overview.actionableEvidence / stats.overview.totalRecords) * 100);

  return (
    <div className="p-6 space-y-6 overflow-auto max-h-screen">
      {/* Header */}
      <div className="border-b border-primary pb-4">
        <h1 className="text-2xl font-bold font-mono text-primary uppercase tracking-wider">
          STATISTICAL ANALYSIS
        </h1>
        <p className="text-sm text-muted-foreground font-mono mt-2">
          Comprehensive data analysis and trend visualization
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-4 border-2 border-primary">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-mono text-muted-foreground uppercase">Total Records</p>
              <p className="text-2xl font-bold font-mono text-primary">{stats.overview.totalRecords.toLocaleString()}</p>
            </div>
            <BarChart3 className="w-8 h-8 text-primary opacity-50" />
          </div>
        </Card>

        <Card className="p-4 border-2 border-secondary">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-mono text-muted-foreground uppercase">Actionable Evidence</p>
              <p className="text-2xl font-bold font-mono text-secondary">{stats.overview.actionableEvidence.toLocaleString()}</p>
              <p className="text-xs font-mono text-muted-foreground mt-1">{actionabilityRate}% Rate</p>
            </div>
            <Target className="w-8 h-8 text-secondary opacity-50" />
          </div>
        </Card>

        <Card className="p-4 border-2 border-accent">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-mono text-muted-foreground uppercase">Peak Month</p>
              <p className="text-lg font-bold font-mono text-accent">{stats.trends.peakMonth}</p>
              <p className="text-xs font-mono text-muted-foreground mt-1">{stats.distributions.byMonth[stats.trends.peakMonth]} records</p>
            </div>
            <TrendingUp className="w-8 h-8 text-accent opacity-50" />
          </div>
        </Card>

        <Card className="p-4 border-2 border-primary">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-mono text-muted-foreground uppercase">Avg/Month</p>
              <p className="text-2xl font-bold font-mono text-primary">{stats.trends.averagePerMonth}</p>
            </div>
            <Activity className="w-8 h-8 text-primary opacity-50" />
          </div>
        </Card>
      </div>

      {/* Charts Row 1: Evidence Strength & Type Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Strength Distribution */}
        <Card className="p-6 border-2 border-primary">
          <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-primary mb-4">
            EVIDENCE STRENGTH DISTRIBUTION
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={strengthData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percentage }) => `${name}: ${percentage}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {strengthData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={STRENGTH_COLORS[entry.name.toLowerCase() as keyof typeof STRENGTH_COLORS] || COLORS.cyan} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {strengthData.map((item) => (
              <div key={item.name} className="flex items-center gap-2">
                <div 
                  className="w-3 h-3 rounded-sm" 
                  style={{ backgroundColor: STRENGTH_COLORS[item.name.toLowerCase() as keyof typeof STRENGTH_COLORS] || COLORS.cyan }}
                />
                <span className="text-xs font-mono">{item.name}: {item.value}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Type Distribution */}
        <Card className="p-6 border-2 border-secondary">
          <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-secondary mb-4">
            EVIDENCE TYPE BREAKDOWN
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={typeData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis dataKey="name" stroke="#888" style={{ fontSize: '11px' }} />
              <YAxis stroke="#888" />
              <Tooltip 
                contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #00ffff' }}
                labelStyle={{ color: '#00ffff' }}
              />
              <Bar dataKey="count" fill={COLORS.magenta} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Timeline Trend */}
      <Card className="p-6 border-2 border-accent">
        <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-accent mb-4">
          EVIDENCE COLLECTION TIMELINE (Last 12 Months)
        </h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={timelineData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#333" />
            <XAxis dataKey="month" stroke="#888" style={{ fontSize: '11px' }} />
            <YAxis stroke="#888" />
            <Tooltip 
              contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #ffff00' }}
              labelStyle={{ color: '#ffff00' }}
            />
            <Line type="monotone" dataKey="count" stroke={COLORS.yellow} strokeWidth={2} dot={{ fill: COLORS.yellow, r: 4 }} />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      {/* Correlation Analysis */}
      <Card className="p-6 border-2 border-primary">
        <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-primary mb-4">
          CORRELATION ANALYSIS
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 border border-card-border rounded">
            <p className="text-xs font-mono text-muted-foreground uppercase mb-2">Biometric-Flight Correlation</p>
            <div className="flex items-end gap-2">
              <p className="text-3xl font-bold font-mono text-primary">{stats.correlations.biometricFlightCorrelation.toFixed(3)}</p>
              <Badge variant="outline" className="mb-1 font-mono">
                {stats.correlations.biometricFlightCorrelation > 0.8 ? 'STRONG' : stats.correlations.biometricFlightCorrelation > 0.6 ? 'MODERATE' : 'WEAK'}
              </Badge>
            </div>
          </div>

          <div className="p-4 border border-card-border rounded">
            <p className="text-xs font-mono text-muted-foreground uppercase mb-2">Pattern Consistency</p>
            <div className="flex items-end gap-2">
              <p className="text-3xl font-bold font-mono text-secondary">{(stats.correlations.patternConsistency * 100).toFixed(1)}%</p>
              <Badge variant="outline" className="mb-1 font-mono">
                {stats.correlations.patternConsistency > 0.8 ? 'HIGH' : stats.correlations.patternConsistency > 0.6 ? 'MEDIUM' : 'LOW'}
              </Badge>
            </div>
          </div>

          <div className="p-4 border border-card-border rounded">
            <p className="text-xs font-mono text-muted-foreground uppercase mb-2">Temporal Clustering</p>
            <div className="flex items-end gap-2">
              <p className="text-3xl font-bold font-mono text-accent">{(stats.correlations.temporalClustering * 100).toFixed(1)}%</p>
              <Badge variant="outline" className="mb-1 font-mono">
                {stats.correlations.temporalClustering > 0.8 ? 'SIGNIFICANT' : stats.correlations.temporalClustering > 0.6 ? 'MODERATE' : 'LOW'}
              </Badge>
            </div>
          </div>
        </div>
      </Card>

      {/* Insights */}
      <Card className="p-6 border-2 border-secondary">
        <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-secondary mb-4">
          KEY INSIGHTS
        </h2>
        <ul className="space-y-3">
          {stats.insights.map((insight, idx) => (
            <li key={idx} className="flex gap-3">
              <Badge variant="outline" className="font-mono text-xs shrink-0 h-fit mt-0.5">
                {idx + 1}
              </Badge>
              <span className="text-sm leading-relaxed">{insight}</span>
            </li>
          ))}
        </ul>
      </Card>

      {/* Recommendations */}
      <Card className="p-6 border-2 border-accent">
        <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-accent mb-4">
          STRATEGIC RECOMMENDATIONS
        </h2>
        <ul className="space-y-3">
          {stats.recommendations.map((rec, idx) => (
            <li key={idx} className="flex gap-3">
              <Badge variant="outline" className="font-mono text-xs shrink-0 h-fit mt-0.5">
                {idx + 1}
              </Badge>
              <span className="text-sm leading-relaxed">{rec}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
