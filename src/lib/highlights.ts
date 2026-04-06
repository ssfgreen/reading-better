import type { HighlightAnnotation, GoalAnnotation, ReaderSettings } from "./types";

interface Marker {
  start: number;
  end: number;
  type: "quote" | "goal";
  hidden: boolean;
}

export function applyHighlights(
  text: string,
  keyQuotes: HighlightAnnotation[],
  goalHighlights: GoalAnnotation[],
  settings: ReaderSettings
): string {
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

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
