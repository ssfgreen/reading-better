import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import type {
  ExtractedDocument,
  OverlayData,
  MarginAnnotation,
  DefinitionAnnotation,
  HighlightAnnotation,
  GoalAnnotation,
} from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    const { document, goal, apiKey } = (await request.json()) as {
      document: ExtractedDocument;
      goal: string;
      apiKey: string;
    };

    if (!apiKey) {
      return NextResponse.json(
        { error: "No API key provided" },
        { status: 400 }
      );
    }

    const client = new Anthropic({ apiKey });

    // Build the document text with section markers
    const documentText = document.sections
      .map(
        (s, i) => `[SECTION:${s.id}][INDEX:${i}]\n${s.content}\n[/SECTION]`
      )
      .join("\n\n");

    const goalInstruction = goal
      ? `
## Goal-Based Highlights
The reader's goal is: "${goal}"
Find and highlight specific passages that address this goal. For each, provide:
- The exact quote from the text
- A brief margin comment explaining how it addresses the goal
Include these in the "goalHighlights" array.`
      : `No specific reading goal provided. Leave "goalHighlights" as an empty array.`;

    const response = await client.messages.create({
      model: "claude-sonnet-4-5-20250514",
      max_tokens: 8000,
      messages: [
        {
          role: "user",
          content: `You are an AI reading assistant helping a dyslexic reader comprehend a document faster. Analyze this document and generate overlay annotations.

## Document
${documentText}

## Instructions

Generate the following overlay data as JSON:

### 1. Subheadings (left margin)
For each section, generate a short descriptive subheading (3-6 words) that captures the topic. Place one per section.

### 2. Summaries (left margin, below subheadings)
For each section, write a 1-2 sentence summary of the key point.

### 3. Definitions (right margin)
Identify technical terms, jargon, or complex vocabulary. For each:
- "term": the exact word/phrase as it appears in the text
- "definition": ultra-brief definition, 5 words MAX
- "sectionId": which section it appears in
- "paragraphIndex": which paragraph (0-indexed) within the section

### 4. Key Quotes
Identify the most important 3-8 statements in the entire document. Use EXACT text from the document.

${goalInstruction}

## Output Format
Respond with ONLY valid JSON (no markdown, no explanation):
{
  "subheadings": [{"id": "sh-0", "sectionId": "section-0", "text": "...", "paragraphIndex": 0}],
  "summaries": [{"id": "sum-0", "sectionId": "section-0", "text": "...", "paragraphIndex": 0}],
  "definitions": [{"id": "def-0", "sectionId": "section-0", "term": "...", "definition": "...", "paragraphIndex": 0}],
  "keyQuotes": [{"id": "kq-0", "sectionId": "section-0", "quote": "exact text...", "paragraphIndex": 0}],
  "goalHighlights": [{"id": "gh-0", "sectionId": "section-0", "quote": "exact text...", "comment": "...", "paragraphIndex": 0}]
}`,
        },
      ],
    });

    const responseText =
      response.content[0].type === "text" ? response.content[0].text : "";

    // Parse the JSON response - handle possible markdown wrapping
    let overlayData: OverlayData;
    try {
      const cleaned = responseText
        .replace(/^```json?\s*\n?/, "")
        .replace(/\n?```\s*$/, "")
        .trim();
      overlayData = JSON.parse(cleaned);
    } catch {
      console.error("Failed to parse overlay JSON:", responseText.slice(0, 500));
      return NextResponse.json(
        { error: "Failed to parse AI analysis response" },
        { status: 500 }
      );
    }

    // Validate and type-check the response
    const validated: OverlayData = {
      subheadings: validateArray<MarginAnnotation>(overlayData.subheadings),
      summaries: validateArray<MarginAnnotation>(overlayData.summaries),
      definitions: validateArray<DefinitionAnnotation>(overlayData.definitions),
      keyQuotes: validateArray<HighlightAnnotation>(overlayData.keyQuotes),
      goalHighlights: validateArray<GoalAnnotation>(
        overlayData.goalHighlights
      ),
    };

    return NextResponse.json(validated);
  } catch (err) {
    console.error("Analyze error:", err);
    const message = err instanceof Error ? err.message : "Analysis failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function validateArray<T>(arr: unknown): T[] {
  if (!Array.isArray(arr)) return [];
  return arr as T[];
}
