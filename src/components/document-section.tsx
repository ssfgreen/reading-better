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
import { applyHighlights } from "@/lib/highlights";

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

