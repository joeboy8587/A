import { patternAnalysis, type FlightScreenshot, type ThreatEvent } from "./pattern-analysis";
import type { IStorage } from "./storage";

/**
 * Evidence Import Service
 * Handles safe import of evidence data with SHA-256 deduplication
 */

export interface ImportResult {
  success: boolean;
  imported: {
    flight_screenshots: number;
    threat_events: number;
    timeline_events: number;
  };
  skipped_duplicates: {
    flight_screenshots: number;
    threat_events: number;
    timeline_events: number;
  };
  errors: string[];
  pattern_analysis?: any;
}

export class ImportService {
  constructor(private storage: IStorage) {}

  /**
   * Import flight screenshot data with duplicate detection
   */
  async importFlightScreenshots(csvData: string): Promise<ImportResult> {
    const result: ImportResult = {
      success: true,
      imported: {
        flight_screenshots: 0,
        threat_events: 0,
        timeline_events: 0,
      },
      skipped_duplicates: {
        flight_screenshots: 0,
        threat_events: 0,
        timeline_events: 0,
      },
      errors: [],
    };

    try {
      const screenshots = patternAnalysis.parseFlightScreenshots(csvData);

      for (const screenshot of screenshots) {
        // Generate hash for deduplication
        const recordHash = patternAnalysis.generateRecordHash(screenshot);

        // Check if already exists in database
        const existing = await this.checkDuplicateByHash(recordHash, "flight_screenshot");

        if (existing) {
          result.skipped_duplicates.flight_screenshots++;
          continue;
        }

        // Import to database (we'll extend the schema for this)
        await this.storeFlightScreenshot(screenshot, recordHash);
        result.imported.flight_screenshots++;
      }
    } catch (error) {
      result.success = false;
      result.errors.push(`Flight screenshot import error: ${error instanceof Error ? error.message : String(error)}`);
    }

    return result;
  }

  /**
   * Import threat timeline events with duplicate detection
   */
  async importThreatEvents(jsonData: string): Promise<ImportResult> {
    const result: ImportResult = {
      success: true,
      imported: {
        flight_screenshots: 0,
        threat_events: 0,
        timeline_events: 0,
      },
      skipped_duplicates: {
        flight_screenshots: 0,
        threat_events: 0,
        timeline_events: 0,
      },
      errors: [],
    };

    try {
      const threats: ThreatEvent[] = JSON.parse(jsonData);

      for (const threat of threats) {
        const recordHash = patternAnalysis.generateRecordHash(threat);
        const existing = await this.checkDuplicateByHash(recordHash, "threat_event");

        if (existing) {
          result.skipped_duplicates.threat_events++;
          continue;
        }

        await this.storeThreatEvent(threat, recordHash);
        result.imported.threat_events++;
      }
    } catch (error) {
      result.success = false;
      result.errors.push(`Threat event import error: ${error instanceof Error ? error.message : String(error)}`);
    }

    return result;
  }

  /**
   * Import full dataset with pattern analysis
   */
  async importWithAnalysis(
    flightCsv?: string,
    threatJson?: string,
    timelineCsv?: string
  ): Promise<ImportResult> {
    const result: ImportResult = {
      success: true,
      imported: {
        flight_screenshots: 0,
        threat_events: 0,
        timeline_events: 0,
      },
      skipped_duplicates: {
        flight_screenshots: 0,
        threat_events: 0,
        timeline_events: 0,
      },
      errors: [],
    };

    // Parse all datasets
    const screenshots: FlightScreenshot[] = flightCsv ? patternAnalysis.parseFlightScreenshots(flightCsv) : [];
    const threats: ThreatEvent[] = threatJson ? JSON.parse(threatJson) : [];

    // Run pattern analysis BEFORE import
    if (screenshots.length > 0 || threats.length > 0) {
      result.pattern_analysis = patternAnalysis.analyzePatterns(screenshots, threats);
    }

    // Import flight screenshots
    if (flightCsv) {
      const flightResult = await this.importFlightScreenshots(flightCsv);
      result.imported.flight_screenshots = flightResult.imported.flight_screenshots;
      result.skipped_duplicates.flight_screenshots = flightResult.skipped_duplicates.flight_screenshots;
      result.errors.push(...flightResult.errors);
    }

    // Import threat events
    if (threatJson) {
      const threatResult = await this.importThreatEvents(threatJson);
      result.imported.threat_events = threatResult.imported.threat_events;
      result.skipped_duplicates.threat_events = threatResult.skipped_duplicates.threat_events;
      result.errors.push(...threatResult.errors);
    }

    result.success = result.errors.length === 0;
    return result;
  }

  /**
   * Check for duplicate using SHA-256 hash
   */
  private async checkDuplicateByHash(hash: string, recordType: string): Promise<boolean> {
    // Query the imported_evidence table for this hash
    try {
      const existing = await this.storage.getImportedEvidenceByHash(hash);
      return existing !== undefined;
    } catch {
      return false;
    }
  }

  /**
   * Store flight screenshot in database
   */
  private async storeFlightScreenshot(screenshot: FlightScreenshot, hash: string): Promise<void> {
    await this.storage.createImportedEvidence({
      recordType: "flight_screenshot",
      recordHash: hash,
      data: screenshot,
      aircraft: screenshot.aircraft_reg || null,
      timestamp: new Date(screenshot.timestamp),
      location: screenshot.location || null,
      altitude: screenshot.altitude || null,
    });
  }

  /**
   * Store threat event in database
   */
  private async storeThreatEvent(threat: ThreatEvent, hash: string): Promise<void> {
    await this.storage.createImportedEvidence({
      recordType: "threat_event",
      recordHash: hash,
      data: threat,
      aircraft: threat.aircraft_id,
      timestamp: new Date(threat.timestamp),
      location: threat.location,
      threatScore: threat.score,
    });
  }
}
