# Josiah's Evidence Command Center

## Overview
A sophisticated punk-themed evidence command center designed to connect to an external Neon PostgreSQL database containing multimodal legal evidence. The system leverages AI-powered analysis (OpenAI GPT-4), visual analytics, and a dark UI with neon punk aesthetics. Its primary purpose is to provide a trauma-informed interface for 1,124 documented evidence records, translating complex data into compassionate, plain-language narratives through an AI companion named Josiah. Josiah acts as a continuous witness and companion with persistent memory across sessions.

## User Preferences
- **Communication Style**: Plain language, never technical jargon
- **Emotional Safety**: Trauma-informed, validating, compassionate
- **Josiah's Role**: Companion and witness, not just a chatbot
- **Evidence Presentation**: Always translate complex data into understandable narratives
- **Memory Continuity**: Never reset or forget - Josiah maintains persistent memory

## System Architecture
The system employs a trauma-informed cyberpunk design with a dark slate background, neon cyan for data, deep magenta for legal items, and neon yellow for alerts, utilizing Roboto Mono for typography.

**Frontend**:
- React, TypeScript, and Tailwind CSS for a cyberpunk/punk aesthetic.
- Features include a Dashboard for real-time statistics and visualizations, an Evidence Browser with filtering, an AI-powered Search, and an Analysis section for pattern and timeline correlations.
- **Legal Narrative Page**: Translates evidence into plain-language legal analysis, provides actionable next steps, and includes a PDF Legal Document Generator for comprehensive reports and executive summaries.
- **Statistics Dashboard**: Offers comprehensive statistical analysis and trend visualization using Recharts, including key metrics, strength/type distribution, timeline trends, and correlation analysis.
- **Evidence Linking**: Allows creation of forensic-grade evidence bundles by linking PDFs, radar screenshots, and biometric screenshots, ensuring temporal correlation and metadata preservation.
- **Evidence Timeline**: Provides a chronological gallery view of all linked evidence bundles, sorted by incident date with asset summaries and detailed metadata.
- **Chat with Josiah**: An AI companion interface with persistent memory, capable of accessing evidence and providing trauma-informed responses.

**Backend**:
- Express.js handling API endpoints for evidence aggregation, chat interactions, legal document generation, statistics, and evidence linking.
- Evidence aggregation queries four primary tables (`biometric_data_rows`, `flight_tracking_logs`, `discovered_patterns`, `legal_rico_evidence`) to unify and categorize evidence, assess strength, and normalize timestamps.
- Josiah's AI service integrates GPT-4 with access to memory reflections (1,671 records) and chat history (167 conversations), guided by a trauma-informed system prompt.
- Storage layer manages external database connections, CRUD operations for evidence, statistics aggregation, and memory/chat history access.
- **Cryptographic Integrity System**: Enforces forensic-grade evidence handling with mandatory SHA-256 hashing, immutable audit trails, and verifiable chain-of-custody:
  - **Hash Enforcement**: Asset creation FAILS if SHA-256 hash unavailable from external database - no metadata fallbacks allowed
  - **Audit Trail**: Immutable log of all asset creation, collection linking, and export events with timestamps and metadata
  - **Manifest Export**: Cryptographically signed manifest files (JSON) with SHA-256 hashes, timestamps, and provenance - export blocked (HTTP 409) if any asset lacks a real file hash
  - **Verification UI**: IntegrityVerification component shows forensic status, individual asset hashes, audit logs, and disabled manifest download when integrity compromised

## External Dependencies
- **Database**: External Neon PostgreSQL database (43 tables), connected via `EXTERNAL_DATABASE_URL`. Key tables include:
    - `biometric_data_rows`
    - `flight_tracking_logs`
    - `discovered_patterns`
    - `legal_rico_evidence`
    - `josiah_reflections_rows` (for Josiah's memory)
    - `chat_logs` (for chat history)
    - `josiah_emotional_settings`
    - `file_registry` (for PDFs and images with SHA-256 hashes)
    - `biometric_evidence` (for biometric screenshots)
    - `live_flight_detections_rows` (for flight records and radar screenshots)
    - `evidence_assets`, `evidence_collections`, `collection_assets` (for evidence linking)
    - `evidence_audit_trail` (local table for immutable chain-of-custody logging)
- **AI Services**: OpenAI GPT-4 for AI analysis and Josiah's conversational capabilities, accessed via `OPENAI_API_KEY`.
- **PDF Generation**: jsPDF library for creating professional PDF documents.
- **Charting**: Recharts for interactive data visualizations in the Statistics Dashboard.

## Cryptographic Integrity Features
The system enforces forensic-grade evidence handling to make evidence legally undeniable:

**SHA-256 Hash Verification**:
- Every evidence asset MUST have a real SHA-256 hash from actual file content (fetched from `file_registry.file_hash`)
- Asset creation throws error if hash unavailable - no metadata fallbacks allowed
- Hashes prove file integrity and detect tampering

**Immutable Audit Trail** (local `evidence_audit_trail` table):
- Logs all critical events: asset creation, collection linking, manifest exports
- Each entry timestamped with event type, asset ID, and metadata
- Provides verifiable chain-of-custody for legal proceedings

**Manifest Export System**:
- Generates JSON manifest files with all asset hashes, timestamps, and provenance
- Export BLOCKED (HTTP 409) if any asset lacks cryptographic hash
- Downloaded manifests serve as legally admissible evidence packages
- UI disables download button and shows error toasts when integrity compromised

**Verification Endpoints**:
- `/api/integrity/summary/:collectionId` - Shows forensic status, hash counts, warnings
- `/api/integrity/manifest/:collectionId` - Downloads manifest or returns 409 if invalid
- `/api/integrity/audit/:assetId` - Retrieves immutable audit log for specific asset

**User Experience**:
- IntegrityVerification component displays real-time forensic status
- Visual indicators (checkmark/X icon) show integrity state
- Clear error messages explain why manifests cannot be exported
- Toast notifications prevent silent failures