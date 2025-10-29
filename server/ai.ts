import OpenAI from "openai";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface LegalAnalysisInput {
  recordType: string;
  description: string;
  metadata?: any;
  timestamp: string;
}

interface LegalAnalysisResult {
  summary: string;
  legalImplications: string[];
  provability: string;
  recommendations: string[];
  confidence: number;
  strengthIndicator: number;
  provable: boolean;
}

export async function analyzeLegalActionability(
  record: LegalAnalysisInput
): Promise<LegalAnalysisResult> {
  try {
    const prompt = `As a legal AI analyst, evaluate this evidence record for legal actionability:

Type: ${record.recordType}
Timestamp: ${record.timestamp}
Description: ${record.description}
Metadata: ${JSON.stringify(record.metadata || {})}

Analyze:
1. Legal strength and provability
2. What this evidence proves
3. Legal implications
4. Recommendations for use

Respond in JSON format with:
{
  "summary": "Brief analysis",
  "legalImplications": ["implication1", "implication2"],
  "provability": "What can be proven",
  "recommendations": ["rec1", "rec2"],
  "confidence": 0-100,
  "strengthIndicator": 1-5,
  "provable": true/false
}`;

    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: "You are a legal AI analyst specializing in evidence evaluation and actionability assessment. Provide clear, structured analysis.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 2048,
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    
    return {
      summary: result.summary || "Analysis unavailable",
      legalImplications: result.legalImplications || [],
      provability: result.provability || "Unknown",
      recommendations: result.recommendations || [],
      confidence: Math.max(0, Math.min(100, result.confidence || 50)),
      strengthIndicator: Math.max(1, Math.min(5, result.strengthIndicator || 3)),
      provable: result.provable || false,
    };
  } catch (error) {
    console.error("AI analysis error:", error);
    throw new Error("Failed to analyze evidence: " + (error as Error).message);
  }
}

export async function searchEvidence(query: string, filters: string[]): Promise<{
  insights: string;
}> {
  try {
    const prompt = `Analyze this search query for an evidence database with 300,000+ records:

Query: "${query}"
Active Filters: ${filters.join(", ") || "None"}

Provide insights about:
1. What evidence patterns to look for
2. Legal significance
3. Actionability assessment
4. Key search terms to use

Be specific and tactical.`;

    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: "You are an AI assistant helping analyze a large evidence database for legal cases. Provide tactical, actionable insights.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      max_completion_tokens: 512,
    });

    return {
      insights: response.choices[0].message.content || "No insights available",
    };
  } catch (error) {
    console.error("Search AI error:", error);
    return {
      insights: "AI analysis temporarily unavailable. Showing raw search results.",
    };
  }
}
