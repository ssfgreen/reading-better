import { NextRequest, NextResponse } from "next/server";
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist/legacy/build/pdf.mjs";
import Anthropic from "@anthropic-ai/sdk";
import type { ExtractedDocument, DocumentSection } from "@/lib/types";

// Disable worker for server-side usage
GlobalWorkerOptions.workerSrc = "";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;
    const apiKey = formData.get("apiKey") as string;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (!apiKey) {
      return NextResponse.json(
        { error: "No API key provided" },
        { status: 400 }
      );
    }

    // Extract text from PDF using pdfjs-dist
    const buffer = new Uint8Array(await file.arrayBuffer());
    const pdf = await getDocument({ data: buffer, useWorkerFetch: false, isEvalSupported: false, useSystemFonts: true }).promise;

    let fullText = "";
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ");
      fullText += pageText + "\n\n";
    }

    if (!fullText || fullText.trim().length < 50) {
      return NextResponse.json(
        { error: "Could not extract meaningful text from this PDF. It may be image-based or corrupted." },
        { status: 422 }
      );
    }

    // Split into sections (roughly by double newlines / page breaks)
    const rawSections = splitIntoSections(fullText);

    // Validate extraction quality with Haiku
    const client = new Anthropic({ apiKey });

    const sampleText = rawSections
      .slice(0, 5)
      .map((s) => s.content.slice(0, 500))
      .join("\n---\n");

    const validation = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 500,
      messages: [
        {
          role: "user",
          content: `You are validating a PDF text extraction. Review this sample and assess quality.

Sample (first ~2500 chars across sections):
${sampleText}

Respond in JSON only:
{
  "quality": "good" | "fair" | "poor",
  "title": "detected document title or best guess",
  "notes": "brief note on any quality issues (garbled text, missing content, encoding problems) or empty string if good"
}`,
        },
      ],
    });

    const validationText =
      validation.content[0].type === "text" ? validation.content[0].text : "";

    let quality: "good" | "fair" | "poor" = "good";
    let title = file.name.replace(".pdf", "");
    let qualityNotes = "";

    try {
      const parsed = JSON.parse(validationText);
      quality = parsed.quality || "good";
      title = parsed.title || title;
      qualityNotes = parsed.notes || "";
    } catch {
      // If validation parsing fails, continue with defaults
    }

    const sections: DocumentSection[] = rawSections.map((s, i) => ({
      id: `section-${i}`,
      content: s.content,
      pageNumber: s.pageNumber,
    }));

    const document: ExtractedDocument = {
      title,
      sections,
      images: [], // TODO: image extraction in future iteration
      extractionQuality: quality,
      qualityNotes: qualityNotes || undefined,
    };

    return NextResponse.json(document);
  } catch (err) {
    console.error("Extract error:", err);
    const message = err instanceof Error ? err.message : "Extraction failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

interface RawSection {
  content: string;
  pageNumber?: number;
}

function splitIntoSections(text: string): RawSection[] {
  // Split on double newlines, page markers, or large gaps
  const chunks = text.split(/\n{3,}|\f/);
  const sections: RawSection[] = [];
  let currentSection = "";
  let paragraphCount = 0;

  for (const chunk of chunks) {
    const trimmed = chunk.trim();
    if (!trimmed) continue;

    currentSection += (currentSection ? "\n\n" : "") + trimmed;
    paragraphCount++;

    // Group into sections of ~3 paragraphs
    if (paragraphCount >= 3) {
      sections.push({ content: currentSection });
      currentSection = "";
      paragraphCount = 0;
    }
  }

  // Don't lose remaining content
  if (currentSection.trim()) {
    sections.push({ content: currentSection });
  }

  // If we ended up with very few sections, the PDF might use single newlines
  if (sections.length <= 2 && text.length > 1000) {
    return splitBySingleNewlines(text);
  }

  return sections;
}

function splitBySingleNewlines(text: string): RawSection[] {
  const paragraphs = text.split(/\n{2,}/);
  const sections: RawSection[] = [];
  let current = "";
  let count = 0;

  for (const p of paragraphs) {
    const trimmed = p.trim();
    if (!trimmed) continue;
    current += (current ? "\n\n" : "") + trimmed;
    count++;
    if (count >= 3) {
      sections.push({ content: current });
      current = "";
      count = 0;
    }
  }

  if (current.trim()) {
    sections.push({ content: current });
  }

  return sections;
}
