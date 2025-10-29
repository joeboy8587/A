import crypto from "crypto";
import { pool } from "./db";

export interface FileHashResult {
  sha256: string;
  algorithm: "sha256";
  generatedAt: Date;
}

export interface IntegrityVerification {
  verified: boolean;
  originalHash: string;
  currentHash?: string;
  message: string;
}

export class CryptoIntegrity {
  /**
   * Generate SHA-256 hash from file content or data string
   * This creates the digital "fingerprint" that proves file integrity
   */
  generateHash(content: string | Buffer): FileHashResult {
    const hash = crypto
      .createHash("sha256")
      .update(content)
      .digest("hex");

    return {
      sha256: hash,
      algorithm: "sha256",
      generatedAt: new Date(),
    };
  }

  /**
   * Generate hash from external database file reference
   * Used when creating evidence assets from existing files
   */
  async generateHashFromExternalFile(storageLocation: string): Promise<FileHashResult | null> {
    try {
      // For external database files, we fetch the existing hash from file_registry
      const result = await pool.query(
        `SELECT file_hash FROM file_registry WHERE file_path = $1 OR file_name = $1 LIMIT 1`,
        [storageLocation]
      );

      if (result.rows.length > 0 && result.rows[0].file_hash) {
        return {
          sha256: result.rows[0].file_hash,
          algorithm: "sha256",
          generatedAt: new Date(),
        };
      }

      return null;
    } catch (err) {
      console.error("Error fetching hash from external database:", err);
      return null;
    }
  }

  /**
   * Verify file integrity by comparing hashes
   * Returns true if hashes match, false if tampered
   */
  verifyHash(originalHash: string, currentContent: string | Buffer): IntegrityVerification {
    const currentHashResult = this.generateHash(currentContent);

    if (originalHash === currentHashResult.sha256) {
      return {
        verified: true,
        originalHash,
        currentHash: currentHashResult.sha256,
        message: "File integrity verified - no tampering detected",
      };
    }

    return {
      verified: false,
      originalHash,
      currentHash: currentHashResult.sha256,
      message: "INTEGRITY VIOLATION - File has been modified since original capture",
    };
  }

  /**
   * Create audit log entry for chain-of-custody
   */
  async logAuditEvent(params: {
    assetId: string;
    eventType: "created" | "accessed" | "verified" | "exported" | "linked";
    metadata?: Record<string, any>;
    userId?: string;
  }): Promise<void> {
    try {
      await pool.query(
        `INSERT INTO evidence_audit_trail 
         (asset_id, event_type, event_metadata, user_id, event_timestamp)
         VALUES ($1, $2, $3, $4, NOW())`,
        [
          params.assetId,
          params.eventType,
          JSON.stringify(params.metadata || {}),
          params.userId || "system",
        ]
      );
    } catch (err) {
      console.error("Error logging audit event:", err);
    }
  }

  /**
   * Get complete chain-of-custody for an asset
   */
  async getAuditTrail(assetId: string): Promise<any[]> {
    try {
      const result = await pool.query(
        `SELECT 
          event_type,
          event_timestamp,
          user_id,
          event_metadata
         FROM evidence_audit_trail
         WHERE asset_id = $1
         ORDER BY event_timestamp ASC`,
        [assetId]
      );

      return result.rows.map((row) => ({
        eventType: row.event_type,
        timestamp: row.event_timestamp,
        userId: row.user_id,
        metadata: row.event_metadata,
      }));
    } catch (err) {
      console.error("Error fetching audit trail:", err);
      return [];
    }
  }

  /**
   * Generate manifest file for evidence export
   * Includes all hashes, timestamps, and provenance data
   */
  generateManifest(params: {
    collectionId: string;
    assets: Array<{
      id: string;
      fileName: string;
      fileHash: string;
      capturedAt: Date;
      assetType: string;
      metadata?: any;
    }>;
    exportedBy?: string;
  }): string {
    const manifest = {
      manifestVersion: "1.0",
      collectionId: params.collectionId,
      exportTimestamp: new Date().toISOString(),
      exportedBy: params.exportedBy || "system",
      totalAssets: params.assets.length,
      cryptographicMethod: "SHA-256",
      assets: params.assets.map((asset) => ({
        assetId: asset.id,
        fileName: asset.fileName,
        assetType: asset.assetType,
        sha256Hash: asset.fileHash,
        capturedTimestamp: asset.capturedAt.toISOString(),
        metadata: asset.metadata,
      })),
      verification: {
        instructions:
          "To verify integrity, regenerate SHA-256 hash of each file and compare to listed hash",
        hashAlgorithm: "SHA-256",
        tamperDetection: "Any modification will change the hash value",
      },
      chainOfCustody: {
        note: "All access events logged in audit trail",
        reproducible: true,
        forensicGrade: true,
      },
    };

    return JSON.stringify(manifest, null, 2);
  }
}

export const cryptoIntegrity = new CryptoIntegrity();
