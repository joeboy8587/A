# Evidence Command Center

## Overview
A sophisticated punk-themed command center for analyzing 300,000+ multimodal evidence records from an external Neon PostgreSQL database. This system helps analyze legal evidence data with AI-powered actionability assessment.

## Project Structure
- **Frontend**: React + TypeScript + Tailwind CSS with punk aesthetic
- **Backend**: Express.js + PostgreSQL (external Neon database)
- **AI Analysis**: OpenAI GPT-5 for legal actionability assessment

## External Database Connection
The system connects to an existing Neon database with 300,000+ evidence records:
- Connection managed through `EXTERNAL_DATABASE_URL` environment variable
- Tables already exist with substantial data
- Schema designed to map to existing structure

## Design System
- **Theme**: Cyberpunk/Industrial with neon accents
- **Colors**: Dark backgrounds (#1a1f2e), neon magenta primary (#ff00ff), cyan secondary (#00ffff), yellow accents (#ffff00)
- **Typography**: Roboto Mono for terminal/hacker aesthetic
- **Borders**: Minimal rounding (1-3px) for industrial feel
- **Layout**: Information-dense with systematic spacing

## Features
1. **Dashboard**: Key metrics, strength distribution, evidence categories
2. **Evidence Browser**: Search, filter, and view detailed evidence records
3. **Advanced Search**: AI-powered evidence discovery
4. **Legal Analysis**: AI assessment of legal actionability and provability

## Recent Changes
- 2025-01-27: Initial project setup with punk-themed design system
- 2025-01-27: Created complete frontend with Dashboard, Evidence, Search, and Analysis pages
- 2025-01-27: Configured punk color scheme with neon accents

## Next Steps
- Connect to external Neon database
- Implement backend API endpoints
- Integrate OpenAI for legal analysis
- Test with real 300,000+ record dataset
