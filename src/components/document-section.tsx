"use client";

import React from "react";
import type {
  DocumentSection as DocSection,
  MarginAnnotation,
  DefinitionAnnotation,
  HighlightAnnotation,
  GoalAnnotation,
  ReaderSettings,
} from "@/lib/types";

interface DocumentSectionProps {
  section: DocSection;
  subheading?: MarginAnnotation;
  summary?: MarginAnnotation;
  definitions: DefinitionAnnotation[];
  keyQuotes: HighlightAnnotation[];
  goalHighlights: GoalAnnotation[];
  settings: ReaderSettings;
}

export function DocumentSectionView({
  section,
  subheading,
  summary,
  definitions,
  keyQuotes,
  goalHighlights,
  settings,
}: DocumentSectionProps) {
  const paragraphs = section.content.split(/\n{2,}/).filter((p) => p.trim());

  return (
    <div className="relative grid grid-cols-[200px_1fr_200px] gap-4 mb-8">
      {/* Left Margin — Subheadings & Summaries */}
      <div className="flex flex-col gap-2 pt-1">
        {subheading && (
          <div
            className="overlay-annotation"
            data-visible={settings.overlays.subheadings}
          >
            <div className="border-l-2 border-margin-subheading pl-3 py-1">
              <p className="text-xs font-semibold text-margin-subheading leading-tight">
                {subheading.text}
              </p>
            </div>
          </div>
        )}
        {summary && (
          <div
            className="overlay-annotation"
            data-visible={settings.overlays.summaries}
          >
            <div className="pl-3 py-1">
              <p className="text-xs text-margin-summary leading-relaxed">
                {summary.text}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="flex flex-col gap-4">
        {paragraphs.map((paragraph, pIdx) => (
          <ParagraphView
            key={pIdx}
            text={paragraph}
            keyQuotes={keyQuotes.filter((q) => q.paragraphIndex === pIdx)}
            goalHighlights={goalHighlights.filter(
              (g) => g.paragraphIndex === pIdx
            )}
            settings={settings}
          />
        ))}
      </div>

      {/* Right Margin — Definitions & Goal Comments */}
      <div className="flex flex-col gap-3 pt-1">
        {definitions.map((def) => (
          <div
            key={def.id}
            className="overlay-annotation"
            data-visible={settings.overlays.definitions}
          >
            <div className="border-l-2 border-margin-definition pl-3 py-1">
              <p className="text-xs font-semibold text-margin-definition leading-tight">
                {def.term}
              </p>
              <p className="text-xs text-muted leading-snug">
                {def.definition}
              </p>
            </div>
          </div>
        ))}
        {goalHighlights.map((gh) => (
          <div
            key={gh.id}
            className="overlay-annotation"
            data-visible={settings.overlays.goalHighlights}
          >
            <div className="border-l-2 border-margin-goal pl-3 py-1">
              <p className="text-xs text-margin-goal leading-snug">
                {gh.comment}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ParagraphView({
  text,
  keyQuotes,
  goalHighlights,
  settings,
}: {
  text: string;
  keyQuotes: HighlightAnnotation[];
  goalHighlights: GoalAnnotation[];
  settings: ReaderSettings;
}) {
  // Build highlighted version of the text
  const highlighted = applyHighlights(text, keyQuotes, goalHighlights, settings);

  return (
    <p
      className="text-foreground"
      dangerouslySetInnerHTML={{ __html: highlighted }}
    />
  );
}

function applyHighlights(
  text: string,
  keyQuotes: HighlightAnnotation[],
  goalHighlights: GoalAnnotation[],
  settings: ReaderSettings
): string {
  interface Marker {
    start: number;
    end: number;
    type: "quote" | "goal";
    hidden: boolean;
  }

  const markers: Marker[] = [];

  // Find quote positions in text
  for (const q of keyQuotes) {
    const idx = text.toLowerCase().indexOf(q.quote.toLowerCase().slice(0, 60));
    if (idx >= 0) {
      markers.push({
        start: idx,
        end: idx + q.quote.length,
        type: "quote",
        hidden: !settings.overlays.keyQuotes,
      });
    }
  }

  for (const g of goalHighlights) {
    const idx = text.toLowerCase().indexOf(g.quote.toLowerCase().slice(0, 60));
    if (idx >= 0) {
      markers.push({
        start: idx,
        end: idx + g.quote.length,
        type: "goal",
        hidden: !settings.overlays.goalHighlights,
      });
    }
  }

  if (markers.length === 0) return escapeHtml(text);

  // Sort by position
  markers.sort((a, b) => a.start - b.start);

  let result = "";
  let lastEnd = 0;

  for (const m of markers) {
    if (m.start < lastEnd) continue; // skip overlapping
    result += escapeHtml(text.slice(lastEnd, m.start));
    const hiddenAttr = m.hidden ? ' data-hidden="true"' : "";
    result += `<mark data-type="${m.type}"${hiddenAttr}>${escapeHtml(
      text.slice(m.start, m.end)
    )}</mark>`;
    lastEnd = m.end;
  }

  result += escapeHtml(text.slice(lastEnd));
  return result;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
