import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { DocumentSectionView } from "../document-section";
import { DEFAULT_SETTINGS } from "@/lib/types";
import type {
  DocumentSection,
  MarginAnnotation,
  DefinitionAnnotation,
  GoalAnnotation,
} from "@/lib/types";

const mockSection: DocumentSection = {
  id: "section-0",
  content: "First paragraph of text.\n\nSecond paragraph with more content.",
};

const mockSubheading: MarginAnnotation = {
  id: "sh-0",
  sectionId: "section-0",
  text: "Introduction Topic",
  paragraphIndex: 0,
};

const mockSummary: MarginAnnotation = {
  id: "sum-0",
  sectionId: "section-0",
  text: "This section introduces the main topic.",
  paragraphIndex: 0,
};

const mockDefinition: DefinitionAnnotation = {
  id: "def-0",
  sectionId: "section-0",
  term: "paragraph",
  definition: "Distinct text section",
  paragraphIndex: 0,
};

const mockGoalHighlight: GoalAnnotation = {
  id: "gh-0",
  sectionId: "section-0",
  quote: "more content",
  comment: "Addresses the research question",
  paragraphIndex: 1,
};

describe("DocumentSectionView", () => {
  afterEach(() => cleanup());

  it("renders paragraph content", () => {
    render(
      <DocumentSectionView
        section={mockSection}
        definitions={[]}
        keyQuotes={[]}
        goalHighlights={[]}
        settings={DEFAULT_SETTINGS}
      />
    );
    expect(screen.getByText(/First paragraph/)).toBeInTheDocument();
    expect(screen.getByText(/Second paragraph/)).toBeInTheDocument();
  });

  it("renders subheading when provided", () => {
    render(
      <DocumentSectionView
        section={mockSection}
        subheading={mockSubheading}
        definitions={[]}
        keyQuotes={[]}
        goalHighlights={[]}
        settings={DEFAULT_SETTINGS}
      />
    );
    expect(screen.getByText("Introduction Topic")).toBeInTheDocument();
  });

  it("renders summary when provided", () => {
    render(
      <DocumentSectionView
        section={mockSection}
        summary={mockSummary}
        definitions={[]}
        keyQuotes={[]}
        goalHighlights={[]}
        settings={DEFAULT_SETTINGS}
      />
    );
    expect(
      screen.getByText("This section introduces the main topic.")
    ).toBeInTheDocument();
  });

  it("renders definitions in right margin", () => {
    render(
      <DocumentSectionView
        section={mockSection}
        definitions={[mockDefinition]}
        keyQuotes={[]}
        goalHighlights={[]}
        settings={DEFAULT_SETTINGS}
      />
    );
    expect(screen.getByText("paragraph")).toBeInTheDocument();
    expect(screen.getByText("Distinct text section")).toBeInTheDocument();
  });

  it("renders goal highlight comments in right margin", () => {
    render(
      <DocumentSectionView
        section={mockSection}
        definitions={[]}
        keyQuotes={[]}
        goalHighlights={[mockGoalHighlight]}
        settings={DEFAULT_SETTINGS}
      />
    );
    expect(
      screen.getByText("Addresses the research question")
    ).toBeInTheDocument();
  });

  it("hides subheading when overlay is toggled off", () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      overlays: { ...DEFAULT_SETTINGS.overlays, subheadings: false },
    };
    const { container } = render(
      <DocumentSectionView
        section={mockSection}
        subheading={mockSubheading}
        definitions={[]}
        keyQuotes={[]}
        goalHighlights={[]}
        settings={settings}
      />
    );
    const annotation = container.querySelector(
      '.overlay-annotation[data-visible="false"]'
    );
    expect(annotation).toBeInTheDocument();
  });

  it("shows subheading when overlay is enabled", () => {
    const { container } = render(
      <DocumentSectionView
        section={mockSection}
        subheading={mockSubheading}
        definitions={[]}
        keyQuotes={[]}
        goalHighlights={[]}
        settings={DEFAULT_SETTINGS}
      />
    );
    const annotation = container.querySelector(
      '.overlay-annotation[data-visible="true"]'
    );
    expect(annotation).toBeInTheDocument();
  });

  it("renders with no overlays at all", () => {
    render(
      <DocumentSectionView
        section={mockSection}
        definitions={[]}
        keyQuotes={[]}
        goalHighlights={[]}
        settings={DEFAULT_SETTINGS}
      />
    );
    expect(screen.getByText(/First paragraph/)).toBeInTheDocument();
  });

  it("uses three-column grid layout", () => {
    const { container } = render(
      <DocumentSectionView
        section={mockSection}
        definitions={[]}
        keyQuotes={[]}
        goalHighlights={[]}
        settings={DEFAULT_SETTINGS}
      />
    );
    const grid = container.querySelector(".grid");
    expect(grid).toBeInTheDocument();
  });
});
