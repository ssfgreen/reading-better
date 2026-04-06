export interface RawSection {
  content: string;
  pageNumber?: number;
}

export function splitIntoSections(text: string): RawSection[] {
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

export function splitBySingleNewlines(text: string): RawSection[] {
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
