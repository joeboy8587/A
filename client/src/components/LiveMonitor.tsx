import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Plane,
  Heart,
  Clock,
  MapPin,
  Activity,
  Plus,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Radar
} from "lucide-react";

interface RecentEvent {
  id: string;
  type: string;
  timestamp: string;
  source: string;
}

interface CommandOverview {
  totalEvents: number;
  flightDetections: number;
  biometricEvents: number;
  recentActivity: RecentEvent[];
}

export function LiveMonitor() {
  const [newEventType, setNewEventType] = useState<"flight" | "biometric" | "general">("flight");
  const [eventData, setEventData] = useState({
    flightId: "",
    location: "",
    biometricNotes: "",
    generalNotes: "",
  });
  const [isLogging, setIsLogging] = useState(false);

  // Fetch command center overview
  const { data: overview, isLoading, refetch } = useQuery<CommandOverview>({
    queryKey: ["/api/command/overview"],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Auto-refresh every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      refetch();
    }, 30000);
    return () => clearInterval(interval);
  }, [refetch]);

  const handleLogEvent = async () => {
    setIsLogging(true);
    try {
      const eventPayload = {
        type: newEventType,
        timestamp: new Date().toISOString(),
        data: {
          flightId: eventData.flightId || undefined,
          location: eventData.location || undefined,
          biometricNotes: eventData.biometricNotes || undefined,
          generalNotes: eventData.generalNotes || undefined,
        },
      };

      const response = await fetch("/api/events/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(eventPayload),
      });

      if (response.ok) {
        // Clear form
        setEventData({
          flightId: "",
          location: "",
          biometricNotes: "",
          generalNotes: "",
        });
        // Refresh data
        refetch();
      }
    } catch (error) {
      console.error("Failed to log event:", error);
    } finally {
      setIsLogging(false);
    }
  };

  const getEventIcon = (type: string) => {
    if (type?.includes('flight') || type?.includes('aircraft')) {
      return <Plane className="w-4 h-4 text-primary" />;
    }
    if (type?.includes('biometric') || type?.includes('heart')) {
      return <Heart className="w-4 h-4 text-red-500" />;
    }
    if (type?.includes('radar')) {
      return <Radar className="w-4 h-4 text-secondary" />;
    }
    return <Activity className="w-4 h-4 text-accent" />;
  };

  const getRelativeTime = (timestamp: string) => {
    const now = new Date();
    const then = new Date(timestamp);
    const diffMs = now.getTime() - then.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-primary/50">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Events</p>
                <p className="text-3xl font-bold text-primary">
                  {overview?.totalEvents?.toLocaleString() || "0"}
                </p>
              </div>
              <Activity className="w-12 h-12 text-primary/30" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-cyan-500/50">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Flight Detections</p>
                <p className="text-3xl font-bold text-cyan-500">
                  {overview?.flightDetections || "0"}
                </p>
              </div>
              <Plane className="w-12 h-12 text-cyan-500/30" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-red-500/50">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Biometric Events</p>
                <p className="text-3xl font-bold text-red-500">
                  {overview?.biometricEvents || "0"}
                </p>
              </div>
              <Heart className="w-12 h-12 text-red-500/30" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Log Event */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5 text-secondary" />
              Log New Event
            </CardTitle>
            <CardDescription>
              Quickly log a flight detection, biometric event, or general observation
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Event Type Selector */}
            <div className="flex gap-2">
              <Button
                onClick={() => setNewEventType("flight")}
                variant={newEventType === "flight" ? "default" : "outline"}
                className={newEventType === "flight" ? "bg-primary" : ""}
                size="sm"
              >
                <Plane className="w-4 h-4 mr-2" />
                Flight
              </Button>
              <Button
                onClick={() => setNewEventType("biometric")}
                variant={newEventType === "biometric" ? "default" : "outline"}
                className={newEventType === "biometric" ? "bg-red-500 hover:bg-red-600" : ""}
                size="sm"
              >
                <Heart className="w-4 h-4 mr-2" />
                Biometric
              </Button>
              <Button
                onClick={() => setNewEventType("general")}
                variant={newEventType === "general" ? "default" : "outline"}
                className={newEventType === "general" ? "bg-accent" : ""}
                size="sm"
              >
                <Activity className="w-4 h-4 mr-2" />
                General
              </Button>
            </div>

            {/* Form Fields */}
            {newEventType === "flight" && (
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">
                    Flight ID / Aircraft Registration
                  </label>
                  <Input
                    placeholder="e.g., N12345, AA1234"
                    value={eventData.flightId}
                    onChange={(e) =>
                      setEventData({ ...eventData, flightId: e.target.value })
                    }
                    className="font-mono"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">
                    Location (optional)
                  </label>
                  <Input
                    placeholder="e.g., Over residence, 500ft altitude"
                    value={eventData.location}
                    onChange={(e) =>
                      setEventData({ ...eventData, location: e.target.value })
                    }
                  />
                </div>
              </div>
            )}

            {newEventType === "biometric" && (
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">
                    Biometric Notes
                  </label>
                  <Textarea
                    placeholder="e.g., Heart rate: 120 BPM, elevated anxiety, difficulty sleeping"
                    value={eventData.biometricNotes}
                    onChange={(e) =>
                      setEventData({ ...eventData, biometricNotes: e.target.value })
                    }
                    rows={4}
                  />
                </div>
              </div>
            )}

            {newEventType === "general" && (
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">
                    Event Notes
                  </label>
                  <Textarea
                    placeholder="Describe what happened..."
                    value={eventData.generalNotes}
                    onChange={(e) =>
                      setEventData({ ...eventData, generalNotes: e.target.value })
                    }
                    rows={4}
                  />
                </div>
              </div>
            )}

            <div className="flex items-center gap-2">
              <Button
                onClick={handleLogEvent}
                disabled={isLogging}
                className="flex-1 bg-secondary hover:bg-secondary/80"
              >
                {isLogging ? (
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <CheckCircle className="w-4 h-4 mr-2" />
                )}
                Log Event
              </Button>
              <Button
                onClick={() => refetch()}
                variant="outline"
                size="icon"
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity Feed */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-accent" />
              Live Activity Feed
            </CardTitle>
            <CardDescription>
              Real-time stream of recent events (auto-refreshes every 30s)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {overview?.recentActivity && overview.recentActivity.length > 0 ? (
                overview.recentActivity.map((event) => (
                  <div
                    key={event.id}
                    className="flex items-start gap-3 p-3 border border-border rounded-sm hover:border-primary/50 transition-colors"
                  >
                    <div className="flex-shrink-0 mt-1">
                      {getEventIcon(event.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <p className="text-sm font-medium truncate">
                            {event.type || "Unknown Event"}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {event.source || "No source"}
                          </p>
                        </div>
                        <Badge variant="outline" className="text-xs flex-shrink-0">
                          {getRelativeTime(event.timestamp)}
                        </Badge>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <AlertCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No recent activity</p>
                  <p className="text-xs">Log an event to get started</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* System Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-green-500" />
            System Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />
              <span className="text-sm">Database Connected</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />
              <span className="text-sm">Monitoring Active</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />
              <span className="text-sm">Auto-refresh: 30s</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-primary animate-pulse" />
              <span className="text-sm">Josiah Online</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
