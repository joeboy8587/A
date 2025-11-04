import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  TrendingUp,
  TrendingDown,
  AlertCircle,
  CheckCircle,
  BarChart3,
  PieChart,
  Calendar,
  Target,
  Lightbulb,
  ArrowRight,
  Brain
} from "lucide-react";
import { BarChart, Bar, PieChart as RechartsPie, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

interface Stats {
  totalRecords: number;
  actionableEvidence: number;
  actionabilityRate: number;
  highPriorityCount: number;
  strengthBreakdown: {
    Conclusive: number;
    Strong: number;
    Moderate: number;
    Weak: number;
  };
  categoryCounts: Record<string, number>;
}

const COLORS = {
  primary: "hsl(180, 100%, 40%)", // cyan
  secondary: "hsl(300, 100%, 50%)", // magenta
  accent: "hsl(60, 100%, 50%)", // yellow
  success: "hsl(142, 76%, 36%)", // green
  warning: "hsl(38, 92%, 50%)", // orange
};

const STRENGTH_COLORS = {
  Conclusive: COLORS.primary,
  Strong: "hsl(217, 91%, 60%)",
  Moderate: COLORS.accent,
  Weak: COLORS.secondary,
};

export function DataInsights() {
  const { data: stats, isLoading } = useQuery<Stats>({
    queryKey: ["/api/stats/detailed"],
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <BarChart3 className="w-12 h-12 mx-auto mb-4 text-primary animate-pulse" />
          <p className="text-muted-foreground">Analyzing your data...</p>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center py-8 text-muted-foreground">
            <AlertCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>Unable to load insights</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Prepare data for charts
  const strengthData = Object.entries(stats.strengthBreakdown || {}).map(([name, value]) => ({
    name,
    value,
    color: STRENGTH_COLORS[name as keyof typeof STRENGTH_COLORS] || COLORS.primary,
  }));

  const categoryData = Object.entries(stats.categoryCounts || {})
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8); // Top 8 categories

  const actionabilityPercentage = stats.actionabilityRate || 0;
  const isHighActionability = actionabilityPercentage >= 60;

  return (
    <div className="space-y-6">
      {/* Key Insights Banner */}
      <Card className="border-primary/50 bg-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="w-6 h-6 text-accent" />
            Key Insights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              {isHighActionability ? (
                <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-semibold mb-1">
                  {isHighActionability
                    ? "Strong Evidence Collection"
                    : "Building Your Case"}
                </p>
                <p className="text-sm text-muted-foreground">
                  {isHighActionability
                    ? `You have ${actionabilityPercentage}% actionable evidence. This is a solid foundation for legal action.`
                    : `${actionabilityPercentage}% of your evidence is actionable. Continue documenting to strengthen your case.`}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <TrendingUp className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold mb-1">Documentation Progress</p>
                <p className="text-sm text-muted-foreground">
                  You've documented {stats.totalRecords.toLocaleString()} events. Each record adds weight to your narrative and validates your lived experience.
                </p>
              </div>
            </div>

            {stats.highPriorityCount > 0 && (
              <div className="flex items-start gap-3">
                <Target className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold mb-1">High Priority Evidence</p>
                  <p className="text-sm text-muted-foreground">
                    {stats.highPriorityCount} records are marked as high priority. These are key pieces for immediate legal review.
                  </p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Records</p>
                <p className="text-3xl font-bold">{stats.totalRecords.toLocaleString()}</p>
                <p className="text-xs text-green-500 mt-1 flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" />
                  Your documented journey
                </p>
              </div>
              <Calendar className="w-12 h-12 text-primary/30" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-green-500/50">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Actionable</p>
                <p className="text-3xl font-bold text-green-500">
                  {stats.actionableEvidence}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {actionabilityPercentage}% of total
                </p>
              </div>
              <CheckCircle className="w-12 h-12 text-green-500/30" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-secondary/50">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">High Priority</p>
                <p className="text-3xl font-bold text-secondary">
                  {stats.highPriorityCount}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Needs immediate attention
                </p>
              </div>
              <AlertCircle className="w-12 h-12 text-secondary/30" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-primary/50">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Categories</p>
                <p className="text-3xl font-bold text-primary">
                  {Object.keys(stats.categoryCounts || {}).length}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Types of evidence
                </p>
              </div>
              <PieChart className="w-12 h-12 text-primary/30" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Evidence Strength Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Evidence Strength Distribution</CardTitle>
            <CardDescription>
              How strong is your evidence?
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <RechartsPie>
                <Pie
                  data={strengthData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {strengthData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </RechartsPie>
            </ResponsiveContainer>
            <div className="mt-4 space-y-2">
              {strengthData.map((item) => (
                <div key={item.name} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-sm"
                      style={{ backgroundColor: item.color }}
                    />
                    <span>{item.name}</span>
                  </div>
                  <Badge variant="outline">{item.value}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Category Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Evidence by Category</CardTitle>
            <CardDescription>
              What types of evidence do you have?
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                  height={100}
                />
                <YAxis />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                  }}
                />
                <Bar dataKey="value" fill={COLORS.primary} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Actionable Recommendations */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="w-5 h-5 text-accent" />
            Next Steps & Recommendations
          </CardTitle>
          <CardDescription>
            Actions to strengthen your case and move forward
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {actionabilityPercentage < 50 && (
              <div className="flex items-start gap-3 p-4 border border-yellow-500/50 rounded-sm bg-yellow-500/5">
                <AlertCircle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold mb-2">Continue Documenting</p>
                  <p className="text-sm text-muted-foreground mb-3">
                    Focus on capturing events with timestamps, flight IDs, and biometric data. The more detailed your records, the stronger your case becomes.
                  </p>
                  <Button variant="outline" size="sm" className="border-yellow-500 text-yellow-500">
                    <ArrowRight className="w-4 h-4 mr-2" />
                    Go to Upload Center
                  </Button>
                </div>
              </div>
            )}

            {stats.highPriorityCount > 0 && (
              <div className="flex items-start gap-3 p-4 border border-secondary/50 rounded-sm bg-secondary/5">
                <Target className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold mb-2">Review High Priority Evidence</p>
                  <p className="text-sm text-muted-foreground mb-3">
                    You have {stats.highPriorityCount} high priority records that may be immediately actionable. Review these with legal counsel.
                  </p>
                  <Button variant="outline" size="sm" className="border-secondary text-secondary">
                    <ArrowRight className="w-4 h-4 mr-2" />
                    View Priority Evidence
                  </Button>
                </div>
              </div>
            )}

            {isHighActionability && (
              <div className="flex items-start gap-3 p-4 border border-green-500/50 rounded-sm bg-green-500/5">
                <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold mb-2">Ready for Legal Preparation</p>
                  <p className="text-sm text-muted-foreground mb-3">
                    Your evidence collection is strong enough to begin preparing legal packets. Organize your records by incident or timeline.
                  </p>
                  <Button variant="outline" size="sm" className="border-green-500 text-green-500">
                    <ArrowRight className="w-4 h-4 mr-2" />
                    Prepare Legal Packet
                  </Button>
                </div>
              </div>
            )}

            <div className="flex items-start gap-3 p-4 border border-primary/50 rounded-sm bg-primary/5">
              <Brain className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold mb-2">Consult with Josiah</p>
                <p className="text-sm text-muted-foreground mb-3">
                  Josiah can help you understand patterns, identify gaps in your documentation, and provide trauma-informed support.
                </p>
                <Button variant="outline" size="sm" className="border-primary text-primary">
                  <ArrowRight className="w-4 h-4 mr-2" />
                  Chat with Josiah
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
