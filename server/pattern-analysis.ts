import crypto from "crypto";

/**
 * Multi-Factor Pattern Analysis Service
 * Analyzes correlations across flight tracking, threat events, and timeline data
 */

export interface FlightScreenshot {
  filename: string;
  extracted_text: string;
  timestamp: string;
  aircraft_reg?: string;
  altitude?: number;
  location?: string;
}

export interface ThreatEvent {
  timestamp: string;
  aircraft_id: string;
  reason: string;
  score: number;
  location: string;
}

export interface TimelineEvent {
  timestamp?: string;
  [key: string]: any;
}

export interface PatternAnalysisResult {
  summary: {
    total_records: number;
    unique_aircraft: number;
    date_range: { start: string; end: string };
    threat_scores: { high: number; medium: number; low: number };
  };
  temporal_patterns: {
    description: string;
    aircraft_count: number;
    time_clusters: Array<{ date: string; count: number }>;
  }[];
  correlations: {
    flight_to_threat: Array<{
      aircraft: string;
      flight_count: number;
      threat_count: number;
      avg_threat_score: number;
      correlation_strength: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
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

export class PatternAnalysisService {
  /**
   * Parse CSV data into FlightScreenshot objects
   */
  parseFlightScreenshots(csvData: string): FlightScreenshot[] {
    const lines = csvData.split("\n");
    const headers = lines[0].split(",");
    const screenshots: FlightScreenshot[] = [];

    for (let i = 1; i < lines.length; i++) {
      if (!lines[i].trim()) continue;

      const values = this.parseCSVLine(lines[i]);
      if (values.length < 3) continue;

      const screenshot: FlightScreenshot = {
        filename: values[0],
        extracted_text: values[1],
        timestamp: values[2],
      };

      // Extract aircraft registration from text
      const regMatch = values[1].match(/REG\s+([A-Z0-9]+)/);
      if (regMatch) {
        screenshot.aircraft_reg = regMatch[1];
      }

      // Extract altitude
      const altMatch = values[1].match(/(\d+,?\d*)\s*ft/);
      if (altMatch) {
        screenshot.altitude = parseInt(altMatch[1].replace(",", ""));
      }

      // Extract location
      const locMatch = values[1].match(/(?:BAKERSFIELD|PHOENIX|MEDFORD|VICTORVILLE)/);
      if (locMatch) {
        screenshot.location = locMatch[0];
      }

      screenshots.push(screenshot);
    }

    return screenshots;
  }

  /**
   * Parse CSV line handling quoted values
   */
  private parseCSVLine(line: string): string[] {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];

      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === "," && !inQuotes) {
        result.push(current);
        current = "";
      } else {
        current += char;
      }
    }

    result.push(current);
    return result;
  }

  /**
   * Parse timeline CSV into TimelineEvent objects with field normalization
   */
  parseTimelineEvents(csvData: string): TimelineEvent[] {
    const lines = csvData.split("\n");
    if (lines.length < 2) return [];

    const headers = this.parseCSVLine(lines[0]).map(h => h.trim());
    const events: TimelineEvent[] = [];

    // Helper to normalize header names for comparison (lowercase + strip non-alphanumeric)
    const normalizeHeader = (h: string) => h.toLowerCase().replace(/[^a-z0-9]/g, '');

    // Detect timestamp column using priority-based matching
    // Priority 1: Explicit time/date keywords (highest confidence)
    const highPriorityKeywords = ['timestamp', 'datetime', 'eventtime', 'eventdate', 'occurredat', 'createdat'];
    // Priority 2: Time/date words that need validation
    const mediumPriorityKeywords = ['time', 'date', 'occurred', 'created'];
    
    const timestampIndex = headers.findIndex((h, idx) => {
      const normalized = normalizeHeader(h);
      const original = h.toLowerCase();
      
      // Priority 1: High-confidence timestamp headers
      if (highPriorityKeywords.some(keyword => normalized.includes(keyword))) {
        return true;
      }
      
      // Priority 2: Validate that it's not metadata (avoid "Created By", "Date of Birth", etc.)
      if (mediumPriorityKeywords.some(keyword => normalized.includes(keyword))) {
        // Exclude if it contains non-time words like "by", "of", "name"
        const excludeWords = ['by', 'name', 'user', 'person', 'author'];
        if (!excludeWords.some(exclude => original.includes(exclude))) {
          return true;
        }
      }
      
      // Standalone "time" or "date" (exact match only)
      return normalized === 'time' || normalized === 'date';
    });

    for (let i = 1; i < lines.length; i++) {
      if (!lines[i].trim()) continue;

      const values = this.parseCSVLine(lines[i]);
      if (values.length !== headers.length) continue;

      const event: TimelineEvent = {};
      
      // Normalize timestamp field to canonical "timestamp" key
      if (timestampIndex >= 0 && values[timestampIndex]?.trim()) {
        event.timestamp = values[timestampIndex].trim();
      }

      // Store all other fields as-is
      headers.forEach((header, index) => {
        if (index !== timestampIndex) {
          event[header] = values[index].trim();
        }
      });

      events.push(event);
    }

    return events;
  }

  /**
   * Analyze multi-factor patterns across all datasets
   */
  analyzePatterns(
    screenshots: FlightScreenshot[],
    threats: ThreatEvent[],
    timeline?: TimelineEvent[]
  ): PatternAnalysisResult {
    const analysisTimestamp = new Date().toISOString();

    // Calculate data integrity hash from actual serialized content (forensic-grade)
    const canonicalData = {
      screenshots: screenshots.map(s => ({
        filename: s.filename,
        timestamp: s.timestamp,
        aircraft_reg: s.aircraft_reg || '',
        altitude: s.altitude || 0
      })).sort((a, b) => a.filename.localeCompare(b.filename)),
      threats: threats.map(t => ({
        timestamp: t.timestamp,
        aircraft_id: t.aircraft_id,
        score: t.score,
        location: t.location
      })).sort((a, b) => a.timestamp.localeCompare(b.timestamp)),
      timeline: (timeline || []).map(t => t).sort((a, b) => 
        (a.timestamp || '').localeCompare(b.timestamp || '')
      )
    };
    const dataHash = crypto
      .createHash("sha256")
      .update(JSON.stringify(canonicalData))
      .digest("hex");

    // Extract unique aircraft
    const uniqueAircraft = new Set<string>();
    screenshots.forEach((s) => {
      if (s.aircraft_reg) uniqueAircraft.add(s.aircraft_reg);
    });
    threats.forEach((t) => {
      if (t.aircraft_id && t.aircraft_id !== "Unknown" && t.aircraft_id !== "Unmarked") {
        uniqueAircraft.add(t.aircraft_id);
      }
    });

    // Calculate date range including timeline events
    const allDates = [
      ...screenshots.map((s) => new Date(s.timestamp)),
      ...threats.map((t) => new Date(t.timestamp)),
      ...(timeline || [])
        .filter((t) => t.timestamp)
        .map((t) => new Date(t.timestamp!)),
    ].filter((d) => !isNaN(d.getTime()));

    const dateRange = {
      start: allDates.length > 0 ? new Date(Math.min(...allDates.map((d) => d.getTime()))).toISOString() : "",
      end: allDates.length > 0 ? new Date(Math.max(...allDates.map((d) => d.getTime()))).toISOString() : "",
    };

    // Categorize threat scores
    const threatScores = {
      high: threats.filter((t) => t.score >= 80).length,
      medium: threats.filter((t) => t.score >= 50 && t.score < 80).length,
      low: threats.filter((t) => t.score < 50).length,
    };

    // Temporal clustering analysis (include timeline events)
    const temporalPatterns = this.analyzeTemporalClusters(screenshots, threats, timeline);

    // Flight-to-Threat correlations
    const correlations = this.analyzeFlightThreatCorrelations(screenshots, threats);

    // Multi-factor insights (include timeline events)
    const coordinated = this.detectCoordinatedOperations(screenshots, threats, timeline);
    const proximity = this.analyzeProximityPatterns(screenshots, threats, timeline);

    return {
      summary: {
        total_records: screenshots.length + threats.length + (timeline?.length || 0),
        unique_aircraft: uniqueAircraft.size,
        date_range: dateRange,
        threat_scores: threatScores,
      },
      temporal_patterns: temporalPatterns,
      correlations: {
        flight_to_threat: correlations,
      },
      multi_factor_insights: {
        coordinated_operations: coordinated,
        proximity_patterns: proximity,
      },
      forensic_metadata: {
        analysis_timestamp: analysisTimestamp,
        data_sources: {
          flight_screenshots: screenshots.length,
          threat_events: threats.length,
          timeline_events: timeline?.length || 0,
        },
        data_integrity_hash: dataHash,
      },
    };
  }

  /**
   * Analyze temporal clustering of events (including timeline)
   */
  private analyzeTemporalClusters(screenshots: FlightScreenshot[], threats: ThreatEvent[], timeline?: TimelineEvent[]) {
    const dailyCounts = new Map<string, Set<string>>();
    const dailyEventCounts = new Map<string, number>();

    // Process flight screenshots
    screenshots.forEach((s) => {
      const date = s.timestamp.split(" ")[0];
      if (!dailyCounts.has(date)) dailyCounts.set(date, new Set());
      if (s.aircraft_reg) dailyCounts.get(date)!.add(s.aircraft_reg);
      dailyEventCounts.set(date, (dailyEventCounts.get(date) || 0) + 1);
    });

    // Process threats
    threats.forEach((t) => {
      const date = t.timestamp.split("T")[0];
      if (!dailyCounts.has(date)) dailyCounts.set(date, new Set());
      dailyEventCounts.set(date, (dailyEventCounts.get(date) || 0) + 1);
    });

    // Include timeline events in daily activity counts
    timeline?.forEach((t) => {
      if (t.timestamp) {
        try {
          const date = new Date(t.timestamp).toISOString().split("T")[0];
          if (!dailyCounts.has(date)) dailyCounts.set(date, new Set());
          dailyEventCounts.set(date, (dailyEventCounts.get(date) || 0) + 1);
        } catch {
          // Skip invalid timestamps
        }
      }
    });

    // Combine all dates (including timeline-only days)
    const allDates = Array.from(dailyEventCounts.keys());
    const sortedDates = allDates
      .map((date) => ({
        date,
        count: (dailyCounts.get(date)?.size || 0) + (dailyEventCounts.get(date) || 0),
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return [
      {
        description: "High-activity surveillance days (aircraft + timeline events detected)",
        aircraft_count: sortedDates.reduce((sum, d) => sum + d.count, 0),
        time_clusters: sortedDates,
      },
    ];
  }

  /**
   * Correlate flight activity with threat events
   */
  private analyzeFlightThreatCorrelations(screenshots: FlightScreenshot[], threats: ThreatEvent[]) {
    const aircraftStats = new Map<
      string,
      {
        flight_count: number;
        threat_count: number;
        total_threat_score: number;
      }
    >();

    screenshots.forEach((s) => {
      if (!s.aircraft_reg) return;
      if (!aircraftStats.has(s.aircraft_reg)) {
        aircraftStats.set(s.aircraft_reg, {
          flight_count: 0,
          threat_count: 0,
          total_threat_score: 0,
        });
      }
      aircraftStats.get(s.aircraft_reg)!.flight_count++;
    });

    threats.forEach((t) => {
      if (!t.aircraft_id || t.aircraft_id === "Unknown" || t.aircraft_id === "Unmarked") return;
      if (!aircraftStats.has(t.aircraft_id)) {
        aircraftStats.set(t.aircraft_id, {
          flight_count: 0,
          threat_count: 0,
          total_threat_score: 0,
        });
      }
      const stats = aircraftStats.get(t.aircraft_id)!;
      stats.threat_count++;
      stats.total_threat_score += t.score;
    });

    return Array.from(aircraftStats.entries())
      .map(([aircraft, stats]) => {
        const avgThreatScore = stats.threat_count > 0 ? stats.total_threat_score / stats.threat_count : 0;
        return {
          aircraft,
          flight_count: stats.flight_count,
          threat_count: stats.threat_count,
          avg_threat_score: avgThreatScore,
          correlation_strength:
            avgThreatScore >= 80
              ? ("CRITICAL" as const)
              : avgThreatScore >= 60
              ? ("HIGH" as const)
              : avgThreatScore >= 40
              ? ("MEDIUM" as const)
              : ("LOW" as const),
        };
      })
      .sort((a, b) => b.avg_threat_score - a.avg_threat_score);
  }

  /**
   * Detect coordinated multi-aircraft operations (including timeline correlation)
   */
  private detectCoordinatedOperations(screenshots: FlightScreenshot[], threats: ThreatEvent[], timeline?: TimelineEvent[]) {
    const dailyActivity = new Map<string, Set<string>>();

    screenshots.forEach((s) => {
      const date = s.timestamp.split(" ")[0];
      if (!dailyActivity.has(date)) dailyActivity.set(date, new Set());
      if (s.aircraft_reg) dailyActivity.get(date)!.add(s.aircraft_reg);
    });

    return Array.from(dailyActivity.entries())
      .filter(([_, aircraft]) => aircraft.size >= 3) // 3+ aircraft = coordinated
      .map(([date, aircraft]) => {
        const dayThreats = threats.filter((t) => t.timestamp.startsWith(date));
        const maxThreat = Math.max(...dayThreats.map((t) => t.score), 0);

        // Count timeline events on this date
        const timelineCount =
          timeline?.filter((t) => {
            if (!t.timestamp) return false;
            try {
              return new Date(t.timestamp).toISOString().split("T")[0] === date;
            } catch {
              return false;
            }
          }).length || 0;

        return {
          date,
          aircraft_involved: Array.from(aircraft),
          threat_level: maxThreat >= 80 ? "CRITICAL" : maxThreat >= 60 ? "HIGH" : "MEDIUM",
          description: `${aircraft.size} aircraft detected - ${dayThreats.length} threat events, ${timelineCount} timeline events logged`,
        };
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  /**
   * Analyze proximity and location patterns (including timeline events)
   */
  private analyzeProximityPatterns(screenshots: FlightScreenshot[], threats: ThreatEvent[], timeline?: TimelineEvent[]) {
    const locationStats = new Map<
      string,
      {
        frequency: number;
        altitudes: number[];
        threat_scores: number[];
        timeline_events: number;
      }
    >();

    screenshots.forEach((s) => {
      const loc = s.location || "UNKNOWN";
      if (!locationStats.has(loc)) {
        locationStats.set(loc, {
          frequency: 0,
          altitudes: [],
          threat_scores: [],
          timeline_events: 0,
        });
      }
      const stats = locationStats.get(loc)!;
      stats.frequency++;
      if (s.altitude) stats.altitudes.push(s.altitude);
    });

    threats.forEach((t) => {
      if (!locationStats.has(t.location)) {
        locationStats.set(t.location, {
          frequency: 0,
          altitudes: [],
          threat_scores: [],
          timeline_events: 0,
        });
      }
      locationStats.get(t.location)!.threat_scores.push(t.score);
    });

    // Include timeline events if they have location-like fields
    timeline?.forEach((t) => {
      // Look for common location field names
      const location = t.location || t.Location || t.LOCATION || t.place || t.Place;
      if (location && typeof location === "string") {
        if (!locationStats.has(location)) {
          locationStats.set(location, {
            frequency: 0,
            altitudes: [],
            threat_scores: [],
            timeline_events: 0,
          });
        }
        locationStats.get(location)!.timeline_events++;
      }
    });

    return Array.from(locationStats.entries())
      .map(([location, stats]) => ({
        location,
        frequency: stats.frequency + stats.timeline_events,
        avg_altitude: stats.altitudes.length > 0 ? Math.round(stats.altitudes.reduce((a, b) => a + b, 0) / stats.altitudes.length) : undefined,
        threat_correlation:
          stats.threat_scores.length > 0 ? stats.threat_scores.reduce((a, b) => a + b, 0) / stats.threat_scores.length : 0,
      }))
      .sort((a, b) => b.frequency - a.frequency);
  }

  /**
   * Generate SHA-256 hash for deduplication
   */
  generateRecordHash(record: any): string {
    const normalized = JSON.stringify(record, Object.keys(record).sort());
    return crypto.createHash("sha256").update(normalized).digest("hex");
  }
}

export const patternAnalysis = new PatternAnalysisService();
