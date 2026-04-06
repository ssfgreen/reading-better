import { describe, it, expect } from "vitest";
import { DEFAULT_SETTINGS } from "../types";

describe("DEFAULT_SETTINGS", () => {
  it("has lexend as default font", () => {
    expect(DEFAULT_SETTINGS.fontFamily).toBe("lexend");
  });

  it("has readable default font size", () => {
    expect(DEFAULT_SETTINGS.fontSize).toBe(18);
  });

  it("has generous line height for readability", () => {
    expect(DEFAULT_SETTINGS.lineHeight).toBeGreaterThanOrEqual(1.5);
  });

  it("has all overlays enabled by default", () => {
    expect(DEFAULT_SETTINGS.overlays.subheadings).toBe(true);
    expect(DEFAULT_SETTINGS.overlays.summaries).toBe(true);
    expect(DEFAULT_SETTINGS.overlays.definitions).toBe(true);
    expect(DEFAULT_SETTINGS.overlays.keyQuotes).toBe(true);
    expect(DEFAULT_SETTINGS.overlays.goalHighlights).toBe(true);
  });

  it("has positive letter spacing", () => {
    expect(DEFAULT_SETTINGS.letterSpacing).toBeGreaterThan(0);
  });
});
