import OpenAI from "openai";

/**
 * Narrative Analysis Service
 * Extracts key moments, evidence references, and legal themes from user's writings
 */

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface KeyMoment {
  text: string;
  evidenceType?: "aircraft" | "timestamp" | "location" | "biometric" | "threat";
  evidenceValue?: string;
  legalTheme?: string;
}

export interface NarrativeAnalysis {
  keyMoments: KeyMoment[];
  evidenceReferences: {
    aircraft: string[];
    timestamps: string[];
    locations: string[];
    threatDescriptions: string[];
  };
  legalThemes: string[];
  emotionalTone: string;
  prosecutionStrength: "high" | "medium" | "low";
}

export class NarrativeAnalysisService {
  /**
   * Analyze narrative text to extract key moments and evidence references
   */
  async analyzeNarrative(text: string, title: string): Promise<NarrativeAnalysis> {
    const systemPrompt = `You are a legal analyst specializing in surveillance and civil rights cases.
Analyze the provided narrative text and extract:
1. Key moments that reference specific evidence (aircraft, dates/times, locations, threats)
2. All aircraft identifiers (N-numbers, tail numbers)
3. All specific timestamps or date references
4. All location mentions
5. Legal themes (surveillance stalking, RICO, civil rights violations, etc.)
6. Assessment of prosecution strength

Return analysis in JSON format.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: `Analyze this narrative passage titled "${title}":\n\n${text}`,
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
    });

    const analysis = JSON.parse(response.choices[0].message.content || "{}");

    return {
      keyMoments: analysis.keyMoments || [],
      evidenceReferences: {
        aircraft: analysis.aircraft || [],
        timestamps: analysis.timestamps || [],
        locations: analysis.locations || [],
        threatDescriptions: analysis.threatDescriptions || [],
      },
      legalThemes: analysis.legalThemes || [],
      emotionalTone: analysis.emotionalTone || "unknown",
      prosecutionStrength: analysis.prosecutionStrength || "medium",
    };
  }

  /**
   * Extract evidence references from narrative text
   */
  extractEvidenceReferences(text: string): {
    aircraft: string[];
    timestamps: string[];
    locations: string[];
  } {
    const aircraft: string[] = [];
    const timestamps: string[] = [];
    const locations: string[] = [];

    // Extract N-numbers (aircraft tail numbers)
    const nNumberPattern = /N\d{1,5}[A-Z]{0,2}/g;
    const aircraftMatches = text.match(nNumberPattern);
    if (aircraftMatches) {
      aircraft.push(...Array.from(new Set(aircraftMatches)));
    }

    // Extract dates and times
    const datePattern =
      /(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}|\d{1,2}\/\d{1,2}\/\d{2,4}|\d{4}-\d{2}-\d{2}/g;
    const dateMatches = text.match(datePattern);
    if (dateMatches) {
      timestamps.push(...Array.from(new Set(dateMatches)));
    }

    // Extract common locations mentioned in the narrative
    const locationKeywords = [
      "BAKERSFIELD",
      "PHOENIX",
      "MEDFORD",
      "VICTORVILLE",
      "LANCASTER",
      "Kern County",
      "Los Angeles County",
    ];
    locationKeywords.forEach((loc) => {
      if (text.includes(loc)) {
        locations.push(loc);
      }
    });

    return { aircraft, timestamps, locations };
  }

  /**
   * Link narrative passage to evidence in database
   */
  async linkNarrativeToEvidence(
    narrativeId: string,
    keyMoments: KeyMoment[],
    evidenceData: any
  ): Promise<
    Array<{
      evidenceType: string;
      evidenceId: string;
      linkType: string;
      confidence: number;
    }>
  > {
    const links: Array<{
      evidenceType: string;
      evidenceId: string;
      linkType: string;
      confidence: number;
    }> = [];

    // Extract aircraft from key moments
    const aircraftMentions = keyMoments
      .filter((m) => m.evidenceType === "aircraft" && m.evidenceValue)
      .map((m) => m.evidenceValue!);

    // Link to imported evidence with matching aircraft
    if (evidenceData.importedEvidence && aircraftMentions.length > 0) {
      evidenceData.importedEvidence.forEach((record: any) => {
        if (record.aircraft && aircraftMentions.includes(record.aircraft)) {
          links.push({
            evidenceType: "imported_evidence",
            evidenceId: record.id,
            linkType: "direct_reference",
            confidence: 0.95,
          });
        }
      });
    }

    return links;
  }
}

export const narrativeAnalysis = new NarrativeAnalysisService();
