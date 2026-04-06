import { describe, it, expect } from "vitest";
import { applyHighlights, escapeHtml } from "../highlights";
import { DEFAULT_SETTINGS } from "../types";
import type { HighlightAnnotation, GoalAnnotation, ReaderSettings } from "../types";

const makeQuote = (quote: string, id = "kq-0"): HighlightAnnotation => ({
  id,
  sectionId: "section-0",
  quote,
  paragraphIndex: 0,
});

const makeGoal = (quote: string, comment: string, id = "gh-0"): GoalAnnotation => ({
  id,
  sectionId: "section-0",
  quote,
  comment,
  paragraphIndex: 0,
});

describe("escapeHtml", () => {
  it("escapes ampersands", () => {
    expect(escapeHtml("a & b")).toBe("a &amp; b");
  });

  it("escapes angle brackets", () => {
    expect(escapeHtml("<script>")).toBe("&lt;script&gt;");
  });

  it("escapes quotes", () => {
    expect(escapeHtml('"hello"')).toBe("&quot;hello&quot;");
  });

  it("handles empty string", () => {
    expect(escapeHtml("")).toBe("");
  });

  it("handles text with no special characters", () => {
    expect(escapeHtml("plain text")).toBe("plain text");
  });
});

describe("applyHighlights", () => {
  it("returns escaped text when no highlights match", () => {
    const result = applyHighlights("Hello world", [], [], DEFAULT_SETTINGS);
    expect(result).toBe("Hello world");
  });

  it("wraps key quotes in mark tags", () => {
    const text = "This is an important statement in the text.";
    const quote = makeQuote("important statement");
    const result = applyHighlights(text, [quote], [], DEFAULT_SETTINGS);
    expect(result).toContain('<mark data-type="quote">important statement</mark>');
  });

  it("wraps goal highlights in mark tags", () => {
    const text = "The research question is about climate change.";
    const goal = makeGoal("research question", "This addresses the RQ");
    const result = applyHighlights(text, [], [goal], DEFAULT_SETTINGS);
    expect(result).toContain('<mark data-type="goal">research question</mark>');
  });

  it("adds data-hidden when overlay is toggled off", () => {
    const settings: ReaderSettings = {
      ...DEFAULT_SETTINGS,
      overlays: { ...DEFAULT_SETTINGS.overlays, keyQuotes: false },
    };
    const text = "This is important text here.";
    const quote = makeQuote("important text");
    const result = applyHighlights(text, [quote], [], settings);
    expect(result).toContain('data-hidden="true"');
  });

  it("does not add data-hidden when overlay is enabled", () => {
    const text = "This is important text here.";
    const quote = makeQuote("important text");
    const result = applyHighlights(text, [quote], [], DEFAULT_SETTINGS);
    expect(result).not.toContain("data-hidden");
  });

  it("handles case-insensitive matching", () => {
    const text = "The IMPORTANT finding was significant.";
    const quote = makeQuote("important finding");
    const result = applyHighlights(text, [quote], [], DEFAULT_SETTINGS);
    expect(result).toContain("<mark");
  });

  it("handles multiple non-overlapping highlights", () => {
    const text = "First highlight and second highlight in text.";
    const q1 = makeQuote("First highlight", "kq-1");
    const q2 = makeQuote("second highlight", "kq-2");
    const result = applyHighlights(text, [q1, q2], [], DEFAULT_SETTINGS);
    const markCount = (result.match(/<mark/g) || []).length;
    expect(markCount).toBe(2);
  });

  it("skips overlapping highlights", () => {
    const text = "overlapping text region here.";
    const q1 = makeQuote("overlapping text region");
    const q2 = makeQuote("text region here");
    const result = applyHighlights(text, [q1, q2], [], DEFAULT_SETTINGS);
    const markCount = (result.match(/<mark/g) || []).length;
    expect(markCount).toBe(1);
  });

  it("escapes HTML in highlighted text", () => {
    const text = 'Contains <script> & "quotes" in text.';
    const quote = makeQuote('<script> & "quotes"');
    const result = applyHighlights(text, [quote], [], DEFAULT_SETTINGS);
    expect(result).not.toContain("<script>");
    expect(result).toContain("&lt;script&gt;");
  });

  it("handles quote not found in text", () => {
    const text = "Some normal text.";
    const quote = makeQuote("not in the text at all");
    const result = applyHighlights(text, [quote], [], DEFAULT_SETTINGS);
    expect(result).toBe("Some normal text.");
    expect(result).not.toContain("<mark");
  });
});
