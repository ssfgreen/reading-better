export interface ExtractedDocument {
  title: string;
  sections: DocumentSection[];
  images: ExtractedImage[];
  extractionQuality: "good" | "fair" | "poor";
  qualityNotes?: string;
}

export interface DocumentSection {
  id: string;
  content: string;
  pageNumber?: number;
}

export interface ExtractedImage {
  id: string;
  data: string; // base64
  mimeType: string;
  suggestedPlacement?: string; // section id where image should go
  description?: string;
}

export interface OverlayData {
  subheadings: MarginAnnotation[];
  summaries: MarginAnnotation[];
  definitions: DefinitionAnnotation[];
  keyQuotes: HighlightAnnotation[];
  goalHighlights: GoalAnnotation[];
}

export interface MarginAnnotation {
  id: string;
  sectionId: string;
  text: string;
  paragraphIndex: number; // which paragraph this appears after
}

export interface DefinitionAnnotation {
  id: string;
  sectionId: string;
  term: string;
  definition: string; // ultra-brief, ~5 words
  paragraphIndex: number;
}

export interface HighlightAnnotation {
  id: string;
  sectionId: string;
  quote: string; // exact text to highlight
  paragraphIndex: number;
}

export interface GoalAnnotation {
  id: string;
  sectionId: string;
  quote: string;
  comment: string; // margin comment explaining relevance
  paragraphIndex: number;
}

export interface ReaderSettings {
  fontFamily: "system" | "georgia" | "opendyslexic" | "lexend" | "atkinson";
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
  maxWidth: number;
  overlays: {
    subheadings: boolean;
    summaries: boolean;
    definitions: boolean;
    keyQuotes: boolean;
    goalHighlights: boolean;
  };
}

export const DEFAULT_SETTINGS: ReaderSettings = {
  fontFamily: "lexend",
  fontSize: 18,
  lineHeight: 1.8,
  letterSpacing: 0.02,
  maxWidth: 680,
  overlays: {
    subheadings: true,
    summaries: true,
    definitions: true,
    keyQuotes: true,
    goalHighlights: true,
  },
};
