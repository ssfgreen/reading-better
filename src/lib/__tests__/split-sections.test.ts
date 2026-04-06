import { describe, it, expect } from "vitest";
import { splitIntoSections, splitBySingleNewlines } from "../split-sections";

describe("splitIntoSections", () => {
  it("groups paragraphs into sections of 3", () => {
    const text = "Para 1\n\n\nPara 2\n\n\nPara 3\n\n\nPara 4\n\n\nPara 5\n\n\nPara 6";
    const sections = splitIntoSections(text);
    expect(sections).toHaveLength(2);
    expect(sections[0].content).toContain("Para 1");
    expect(sections[0].content).toContain("Para 3");
    expect(sections[1].content).toContain("Para 4");
    expect(sections[1].content).toContain("Para 6");
  });

  it("handles remainder paragraphs", () => {
    const text = "Para 1\n\n\nPara 2\n\n\nPara 3\n\n\nPara 4";
    const sections = splitIntoSections(text);
    expect(sections).toHaveLength(2);
    expect(sections[1].content).toContain("Para 4");
  });

  it("returns empty array for empty input", () => {
    expect(splitIntoSections("")).toHaveLength(0);
    expect(splitIntoSections("   ")).toHaveLength(0);
  });

  it("handles single paragraph", () => {
    const sections = splitIntoSections("Just one paragraph.");
    expect(sections).toHaveLength(1);
    expect(sections[0].content).toBe("Just one paragraph.");
  });

  it("splits on form feed characters", () => {
    const text = "Page 1 content\fPage 2 content\fPage 3 content";
    const sections = splitIntoSections(text);
    expect(sections).toHaveLength(1); // 3 chunks = 1 section
    expect(sections[0].content).toContain("Page 1");
    expect(sections[0].content).toContain("Page 3");
  });

  it("falls back to single newline splitting for long text with few sections", () => {
    // Create text that's >1000 chars but uses double newlines, not triple
    const longPara = "A".repeat(200);
    const text = `${longPara}\n\n${longPara}\n\n${longPara}\n\n${longPara}\n\n${longPara}\n\n${longPara}`;
    // This is >1000 chars and would produce <=2 sections with triple-newline split
    // (since there are no triple newlines), so it falls back
    const sections = splitIntoSections(text);
    expect(sections.length).toBeGreaterThan(1);
  });

  it("trims whitespace from chunks", () => {
    const text = "  Para 1  \n\n\n  Para 2  \n\n\n  Para 3  ";
    const sections = splitIntoSections(text);
    expect(sections[0].content).toBe("Para 1\n\nPara 2\n\nPara 3");
  });

  it("skips empty chunks", () => {
    const text = "Para 1\n\n\n\n\n\n\n\nPara 2\n\n\nPara 3";
    const sections = splitIntoSections(text);
    expect(sections).toHaveLength(1);
    expect(sections[0].content).toContain("Para 1");
  });
});

describe("splitBySingleNewlines", () => {
  it("groups paragraphs separated by double newlines", () => {
    const text = "P1\n\nP2\n\nP3\n\nP4\n\nP5\n\nP6";
    const sections = splitBySingleNewlines(text);
    expect(sections).toHaveLength(2);
  });

  it("handles trailing content", () => {
    const text = "P1\n\nP2\n\nP3\n\nP4";
    const sections = splitBySingleNewlines(text);
    expect(sections).toHaveLength(2);
    expect(sections[1].content).toContain("P4");
  });

  it("returns empty for empty text", () => {
    expect(splitBySingleNewlines("")).toHaveLength(0);
  });
});
