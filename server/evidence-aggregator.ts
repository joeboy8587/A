import { pool } from "./db";

export interface UnifiedEvidence {
  id: string;
  evidenceId: string;
  recordType: string;
  timestamp: Date;
  source: string;
  description: string;
  metadata: any;
  legalStrength?: string;
  actionability?: string;
  category: string;
}

export interface FileRegistryEntry {
  id: string;
  fileName: string;
  filePath: string;
  fileType: string;
  fileSize: number;
  fileHash: string;
  zipSource?: string;
  extractionDate?: Date;
  isDuplicate?: boolean;
}

export interface BiometricScreenshot {
  id: string;
  screenshotFilename: string;
  screenshotPath: string;
  screenshotTimestamp: Date;
  heartRateBpm?: number;
  dataType?: string;
  dataSource?: string;
}

export interface FlightScreenshot {
  id: string;
  weaviateId?: string;
  screenshotFilename?: string;
  timestamp: Date;
  aircraftRegistration?: string;
  aircraftType?: string;
}

export class EvidenceAggregator {
  async getAllEvidence(limit: number = 100, offset: number = 0): Promise<UnifiedEvidence[]> {
    const allEvidence: UnifiedEvidence[] = [];

    // Query biometric evidence
    try {
      const biometric = await pool.query(`
        SELECT 
          id::text,
          evidence_id,
          screenshot_timestamp as timestamp,
          heart_rate_bpm,
          data_source,
          data_type,
          screenshot_filename,
          screenshot_path,
          file_size_bytes
        FROM biometric_evidence
        ORDER BY screenshot_timestamp DESC NULLS LAST
        LIMIT 50
      `);

      biometric.rows.forEach(row => {
        allEvidence.push({
          id: row.id,
          evidenceId: row.evidence_id,
          recordType: 'BIOMETRIC',
          timestamp: row.timestamp || new Date(),
          source: row.data_source || 'biometric_evidence',
          description: `Biometric data: ${row.data_type || 'Unknown type'} - Heart Rate: ${row.heart_rate_bpm || 'N/A'} BPM`,
          metadata: {
            heartRateBpm: row.heart_rate_bpm,
            dataType: row.data_type,
            screenshotFilename: row.screenshot_filename,
            screenshotPath: row.screenshot_path,
            fileSizeBytes: row.file_size_bytes,
          },
          category: 'BIOMETRIC',
          legalStrength: row.heart_rate_bpm ? 'strong' : 'moderate',
          actionability: 'Medical evidence with timestamped biometric readings',
        });
      });
    } catch (err) {
      console.error('Error fetching biometric evidence:', err);
    }

    // Query flight tracking evidence
    try {
      const flights = await pool.query(`
        SELECT 
          id::text,
          evidence_id,
          screenshot_timestamp as timestamp,
          aircraft_registration,
          aircraft_type,
          aircraft_operator,
          screenshot_filename,
          file_size_bytes,
          threat_level,
          surveillance_indicator,
          notes,
          location_area,
          flight_pattern
        FROM flight_tracking_evidence
        ORDER BY screenshot_timestamp DESC NULLS LAST
        LIMIT 50
      `);

      flights.rows.forEach(row => {
        allEvidence.push({
          id: row.id,
          evidenceId: row.evidence_id,
          recordType: 'FLIGHT_TRACKING',
          timestamp: row.timestamp || new Date(),
          source: 'flight_tracking_evidence',
          description: `Flight tracking: ${row.aircraft_registration || 'Unknown'} (${row.aircraft_type || 'Unknown type'}) - ${row.flight_pattern || 'Pattern'} over ${row.location_area || 'Unknown'}`,
          metadata: {
            aircraftRegistration: row.aircraft_registration,
            aircraftType: row.aircraft_type,
            aircraftOperator: row.aircraft_operator,
            screenshotFilename: row.screenshot_filename,
            fileSizeBytes: row.file_size_bytes,
            threatLevel: row.threat_level,
            surveillanceIndicator: row.surveillance_indicator,
            locationArea: row.location_area,
            flightPattern: row.flight_pattern,
            notes: row.notes,
          },
          category: 'FLIGHT',
          legalStrength: row.threat_level === 'critical' || row.surveillance_indicator ? 'conclusive' : 'strong',
          actionability: 'Flight surveillance evidence with aircraft identification and threat assessment',
        });
      });
    } catch (err) {
      console.error('Error fetching flight evidence:', err);
    }

    // Query discovered patterns
    try {
      const patterns = await pool.query(`
        SELECT 
          id::text,
          pattern_type,
          pattern_description,
          confidence_score,
          created_correlations,
          created_at as timestamp,
          significance_level,
          ai_analysis,
          related_entities
        FROM discovered_patterns_rows
        ORDER BY created_at DESC NULLS LAST
        LIMIT 50
      `);

      patterns.rows.forEach(row => {
        const timestamp = row.timestamp ? new Date(row.timestamp) : new Date();
        allEvidence.push({
          id: row.id,
          evidenceId: row.id,
          recordType: 'PATTERN_ANALYSIS',
          timestamp,
          source: 'discovered_patterns_rows',
          description: `AI Pattern: ${row.pattern_type || 'Unknown'} - ${row.pattern_description || 'No description'}`,
          metadata: {
            patternType: row.pattern_type,
            confidenceScore: row.confidence_score,
            createdCorrelations: row.created_correlations,
            significanceLevel: row.significance_level,
            aiAnalysis: row.ai_analysis,
            relatedEntities: row.related_entities,
          },
          category: 'PATTERN',
          legalStrength: row.confidence_score > 0.7 ? 'strong' : 'moderate',
          actionability: `AI-discovered pattern (${row.significance_level || 'unknown'} significance)`,
        });
      });
    } catch (err) {
      console.error('Error fetching patterns:', err);
    }

    // Query legal RICO patterns
    try {
      const rico = await pool.query(`
        SELECT 
          serial_id::text as id,
          operation_date,
          aircraft_count,
          total_flights,
          avg_altitude,
          aircraft_involved,
          pattern_type
        FROM legal_rico_patterns_rows
        ORDER BY operation_date DESC NULLS LAST
        LIMIT 30
      `);

      rico.rows.forEach(row => {
        const timestamp = row.operation_date ? new Date(row.operation_date) : new Date();
        allEvidence.push({
          id: row.id,
          evidenceId: row.id,
          recordType: 'LEGAL_RICO',
          timestamp,
          source: 'legal_rico_patterns_rows',
          description: `RICO Pattern (${row.pattern_type || 'Unknown'}): ${row.aircraft_count || 0} aircraft, ${row.total_flights || 0} total flights at avg ${row.avg_altitude || 0}ft`,
          metadata: {
            operationDate: row.operation_date,
            aircraftCount: row.aircraft_count,
            totalFlights: row.total_flights,
            avgAltitude: row.avg_altitude,
            aircraftInvolved: row.aircraft_involved,
            patternType: row.pattern_type,
          },
          category: 'LEGAL',
          legalStrength: 'conclusive',
          actionability: 'Coordinated aircraft operation pattern - potential RICO predicate',
        });
      });
    } catch (err) {
      console.error('Error fetching RICO patterns:', err);
    }

    // Query case chronology (skipping for now - will add after verifying column names)
    // This table structure needs more investigation

    // Sort by timestamp descending
    allEvidence.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    // Apply pagination
    return allEvidence.slice(offset, offset + limit);
  }

  async searchEvidence(query: string): Promise<UnifiedEvidence[]> {
    const searchTerm = query.toLowerCase();
    const allEvidence = await this.getAllEvidence(500);

    return allEvidence.filter(evidence => 
      evidence.description.toLowerCase().includes(searchTerm) ||
      evidence.recordType.toLowerCase().includes(searchTerm) ||
      evidence.category.toLowerCase().includes(searchTerm) ||
      JSON.stringify(evidence.metadata).toLowerCase().includes(searchTerm)
    );
  }

  async getStats() {
    const strengthDistribution = {
      weak: 0,
      moderate: 0,
      strong: 0,
      conclusive: 0,
    };
    const categories: Record<string, number> = {};
    let totalRecords = 0;
    let actionableEvidence = 0;

    // Get actual table counts and build comprehensive stats
    try {
      const counts = await pool.query(`
        SELECT 
          (SELECT COUNT(*) FROM biometric_evidence) as biometric_count,
          (SELECT COUNT(*) FROM flight_tracking_evidence) as flight_count,
          (SELECT COUNT(*) FROM discovered_patterns_rows) as pattern_count,
          (SELECT COUNT(*) FROM legal_rico_patterns_rows) as rico_count,
          (SELECT COUNT(*) FROM case_chronology_rows) as chronology_count
      `);

      const row = counts.rows[0];
      const biometricCount = parseInt(row.biometric_count);
      const flightCount = parseInt(row.flight_count);
      const patternCount = parseInt(row.pattern_count);
      const ricoCount = parseInt(row.rico_count);
      const chronologyCount = parseInt(row.chronology_count);
      
      totalRecords = biometricCount + flightCount + patternCount + ricoCount + chronologyCount;
      
      // Build categories with actual counts
      categories.BIOMETRIC = biometricCount;
      categories.FLIGHT = flightCount;
      categories.PATTERN = patternCount;
      categories.LEGAL = ricoCount;
      categories.CHRONOLOGY = chronologyCount;
      
      // Estimate strength distribution based on evidence types
      strengthDistribution.moderate = biometricCount; // Biometric data is moderate
      strengthDistribution.strong = patternCount; // Patterns are strong
      strengthDistribution.conclusive = ricoCount + flightCount; // RICO and flight are conclusive
      strengthDistribution.weak = chronologyCount; // Chronology varies
      
      // Actionable evidence (strong + conclusive)
      actionableEvidence = strengthDistribution.strong + strengthDistribution.conclusive;
      
    } catch (err) {
      console.error('Error getting counts:', err);
    }

    return {
      totalRecords,
      actionableEvidence,
      strengthDistribution,
      categories,
    };
  }

  // Fetch PDFs and images from file_registry table
  async getFileRegistry(limit: number = 100, fileType?: string): Promise<FileRegistryEntry[]> {
    try {
      let query = `
        SELECT 
          id::text,
          original_filename as file_name,
          file_path,
          file_type,
          file_size_bytes as file_size,
          file_hash,
          zip_source,
          extraction_date,
          is_duplicate
        FROM file_registry
      `;
      
      if (fileType) {
        query += ` WHERE LOWER(file_type) = LOWER($1)`;
      }
      
      query += ` ORDER BY extraction_date DESC LIMIT ${limit}`;
      
      const result = fileType 
        ? await pool.query(query, [fileType])
        : await pool.query(query);
      
      return result.rows.map(row => ({
        id: row.id,
        fileName: row.file_name,
        filePath: row.file_path,
        fileType: row.file_type,
        fileSize: row.file_size,
        fileHash: row.file_hash,
        zipSource: row.zip_source,
        extractionDate: row.extraction_date ? new Date(row.extraction_date) : undefined,
        isDuplicate: row.is_duplicate,
      }));
    } catch (err) {
      console.error('Error fetching file registry:', err);
      return [];
    }
  }

  // Fetch biometric screenshots
  async getBiometricScreenshots(limit: number = 100): Promise<BiometricScreenshot[]> {
    try {
      const result = await pool.query(`
        SELECT 
          id::text,
          screenshot_filename,
          screenshot_path,
          screenshot_timestamp,
          heart_rate_bpm,
          data_type,
          data_source
        FROM biometric_evidence
        WHERE screenshot_filename IS NOT NULL
        ORDER BY screenshot_timestamp DESC
        LIMIT $1
      `, [limit]);
      
      return result.rows.map(row => ({
        id: row.id,
        screenshotFilename: row.screenshot_filename,
        screenshotPath: row.screenshot_path,
        screenshotTimestamp: row.screenshot_timestamp ? new Date(row.screenshot_timestamp) : new Date(),
        heartRateBpm: row.heart_rate_bpm,
        dataType: row.data_type,
        dataSource: row.data_source,
      }));
    } catch (err) {
      console.error('Error fetching biometric screenshots:', err);
      return [];
    }
  }

  // Fetch flight/radar screenshots from live_flight_detections_rows
  async getFlightScreenshots(limit: number = 100): Promise<FlightScreenshot[]> {
    try {
      const result = await pool.query(`
        SELECT 
          id::text,
          weaviate_id,
          screenshot_filename,
          detected_at as timestamp,
          aircraft_registration,
          aircraft_type
        FROM live_flight_detections_rows
        WHERE screenshot_filename IS NOT NULL 
          OR weaviate_id IS NOT NULL
        ORDER BY detected_at DESC
        LIMIT $1
      `, [limit]);
      
      return result.rows.map(row => ({
        id: row.id,
        weaviateId: row.weaviate_id,
        screenshotFilename: row.screenshot_filename,
        timestamp: row.timestamp ? new Date(row.timestamp) : new Date(),
        aircraftRegistration: row.aircraft_registration,
        aircraftType: row.aircraft_type,
      }));
    } catch (err) {
      console.error('Error fetching flight screenshots from live_flight_detections_rows:', err);
      return [];
    }
  }
}

export const evidenceAggregator = new EvidenceAggregator();
