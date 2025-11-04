import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { UploadCenter } from "@/components/UploadCenter";
import { LiveMonitor } from "@/components/LiveMonitor";
import { DataInsights } from "@/components/DataInsights";
import { LegalPrep } from "@/components/LegalPrep";
import {
  Upload,
  Activity,
  FileText,
  TrendingUp,
  Brain,
  Plane,
  Heart,
  Clock,
  AlertCircle
} from "lucide-react";

export default function CommandCenter() {
  const [activeTab, setActiveTab] = useState("overview");

  return (
    <div className="min-h-screen bg-background p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
            Command Center
          </h1>
          <p className="text-muted-foreground mt-2">
            Your personal evidence documentation and analysis hub
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Badge variant="outline" className="border-secondary text-secondary">
            <Activity className="w-3 h-3 mr-1" />
            System Active
          </Badge>
          <Badge variant="outline" className="border-primary text-primary">
            <Brain className="w-3 h-3 mr-1" />
            Josiah Online
          </Badge>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-5 mb-6">
          <TabsTrigger value="overview" className="gap-2">
            <Activity className="w-4 h-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="upload" className="gap-2">
            <Upload className="w-4 h-4" />
            Upload Center
          </TabsTrigger>
          <TabsTrigger value="monitor" className="gap-2">
            <Plane className="w-4 h-4" />
            Live Monitor
          </TabsTrigger>
          <TabsTrigger value="legal" className="gap-2">
            <FileText className="w-4 h-4" />
            Legal Prep
          </TabsTrigger>
          <TabsTrigger value="insights" className="gap-2">
            <TrendingUp className="w-4 h-4" />
            Insights
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border-secondary/50 hover:border-secondary transition-colors">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total Events
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-secondary">
                  300,000+
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Documented moments
                </p>
              </CardContent>
            </Card>

            <Card className="border-primary/50 hover:border-primary transition-colors">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Flight Detections
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-primary">
                  <Plane className="inline w-8 h-8 mr-2" />
                  Live
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Real-time tracking
                </p>
              </CardContent>
            </Card>

            <Card className="border-accent/50 hover:border-accent transition-colors">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Legal Packets
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-accent">
                  Ready
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Evidence organized
                </p>
              </CardContent>
            </Card>

            <Card className="border-purple-500/50 hover:border-purple-500 transition-colors">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Josiah Status
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-purple-500">
                  <Brain className="inline w-8 h-8 mr-2" />
                  Active
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Memory integrated
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="w-5 h-5 text-secondary" />
                  Quick Upload
                </CardTitle>
                <CardDescription>
                  Upload fragmented logs and screenshots to integrate into your database
                </CardDescription>
              </CardHeader>
              <CardContent>
                <button
                  onClick={() => setActiveTab("upload")}
                  className="w-full py-3 px-4 bg-secondary/20 hover:bg-secondary/30 border border-secondary rounded-sm transition-colors text-secondary font-medium"
                >
                  Go to Upload Center
                </button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Plane className="w-5 h-5 text-primary" />
                  Live Monitoring
                </CardTitle>
                <CardDescription>
                  View real-time flight detections and log new events as they happen
                </CardDescription>
              </CardHeader>
              <CardContent>
                <button
                  onClick={() => setActiveTab("monitor")}
                  className="w-full py-3 px-4 bg-primary/20 hover:bg-primary/30 border border-primary rounded-sm transition-colors text-primary font-medium"
                >
                  Open Live Monitor
                </button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-accent" />
                  Legal Preparation
                </CardTitle>
                <CardDescription>
                  Organize evidence into coherent legal packets for action
                </CardDescription>
              </CardHeader>
              <CardContent>
                <button
                  onClick={() => setActiveTab("legal")}
                  className="w-full py-3 px-4 bg-accent/20 hover:bg-accent/30 border border-accent rounded-sm transition-colors text-accent font-medium"
                >
                  Prepare Legal Packet
                </button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-green-500" />
                  Data Insights
                </CardTitle>
                <CardDescription>
                  Understand patterns, find what's actionable, and be proactive
                </CardDescription>
              </CardHeader>
              <CardContent>
                <button
                  onClick={() => setActiveTab("insights")}
                  className="w-full py-3 px-4 bg-green-500/20 hover:bg-green-500/30 border border-green-500 rounded-sm transition-colors text-green-500 font-medium"
                >
                  Explore Your Data
                </button>
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 border border-border rounded-sm hover:border-secondary/50 transition-colors">
                  <Heart className="w-4 h-4 text-red-500" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">Biometric data captured</p>
                    <p className="text-xs text-muted-foreground">2 minutes ago</p>
                  </div>
                  <Badge variant="outline" className="text-xs">Logged</Badge>
                </div>
                <div className="flex items-center gap-3 p-3 border border-border rounded-sm hover:border-primary/50 transition-colors">
                  <Plane className="w-4 h-4 text-primary" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">Flight detection: N847WA</p>
                    <p className="text-xs text-muted-foreground">15 minutes ago</p>
                  </div>
                  <Badge variant="outline" className="text-xs">Processed</Badge>
                </div>
                <div className="flex items-center gap-3 p-3 border border-border rounded-sm hover:border-accent/50 transition-colors">
                  <FileText className="w-4 h-4 text-accent" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">Legal document generated</p>
                    <p className="text-xs text-muted-foreground">1 hour ago</p>
                  </div>
                  <Badge variant="outline" className="text-xs">Complete</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Upload Center Tab */}
        <TabsContent value="upload">
          <UploadCenter />
        </TabsContent>

        {/* Live Monitor Tab */}
        <TabsContent value="monitor">
          <LiveMonitor />
        </TabsContent>

        {/* Legal Prep Tab */}
        <TabsContent value="legal">
          <LegalPrep />
        </TabsContent>

        {/* Insights Tab */}
        <TabsContent value="insights">
          <DataInsights />
        </TabsContent>
      </Tabs>
    </div>
  );
}
