import { describe, it, expect, vi, beforeEach } from "vitest";

const mockCreate = vi.fn();

// Mock Anthropic SDK - must use class syntax for `new Anthropic()`
vi.mock("@anthropic-ai/sdk", () => {
  return {
    default: class MockAnthropic {
      messages = { create: mockCreate };
    },
  };
});

import { POST } from "../../app/api/analyze/route";
import type { ExtractedDocument } from "@/lib/types";

const mockDocument: ExtractedDocument = {
  title: "Test Doc",
  sections: [
    { id: "section-0", content: "First section content about testing." },
    { id: "section-1", content: "Second section about analysis methods." },
  ],
  images: [],
  extractionQuality: "good",
};

function createMockRequest(body: object): Request {
  return {
    json: () => Promise.resolve(body),
  } as unknown as Request;
}

const validOverlayResponse = JSON.stringify({
  subheadings: [
    { id: "sh-0", sectionId: "section-0", text: "Testing Overview", paragraphIndex: 0 },
  ],
  summaries: [
    { id: "sum-0", sectionId: "section-0", text: "About testing.", paragraphIndex: 0 },
  ],
  definitions: [
    {
      id: "def-0",
      sectionId: "section-0",
      term: "testing",
      definition: "Evaluating software correctness",
      paragraphIndex: 0,
    },
  ],
  keyQuotes: [
    { id: "kq-0", sectionId: "section-0", quote: "content about testing", paragraphIndex: 0 },
  ],
  goalHighlights: [],
});

describe("POST /api/analyze", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 400 when no API key is provided", async () => {
    const request = createMockRequest({
      document: mockDocument,
      goal: "",
      apiKey: "",
    });
    const response = await POST(request as never);
    const data = await response.json();
    expect(response.status).toBe(400);
    expect(data.error).toBe("No API key provided");
  });

  it("returns overlay data for valid request", async () => {
    mockCreate.mockResolvedValue({
      content: [{ type: "text", text: validOverlayResponse }],
    });

    const request = createMockRequest({
      document: mockDocument,
      goal: "",
      apiKey: "sk-test",
    });
    const response = await POST(request as never);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.subheadings).toHaveLength(1);
    expect(data.summaries).toHaveLength(1);
    expect(data.definitions).toHaveLength(1);
    expect(data.keyQuotes).toHaveLength(1);
    expect(data.goalHighlights).toHaveLength(0);
  });

  it("handles JSON wrapped in markdown code fences", async () => {
    mockCreate.mockResolvedValue({
      content: [{ type: "text", text: "```json\n" + validOverlayResponse + "\n```" }],
    });

    const request = createMockRequest({
      document: mockDocument,
      goal: "",
      apiKey: "sk-test",
    });
    const response = await POST(request as never);
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.subheadings).toHaveLength(1);
  });

  it("returns 500 for malformed AI response", async () => {
    mockCreate.mockResolvedValue({
      content: [{ type: "text", text: "not json at all" }],
    });

    const request = createMockRequest({
      document: mockDocument,
      goal: "",
      apiKey: "sk-test",
    });
    const response = await POST(request as never);
    const data = await response.json();
    expect(response.status).toBe(500);
    expect(data.error).toContain("Failed to parse");
  });

  it("includes goal in prompt when provided", async () => {
    mockCreate.mockResolvedValue({
      content: [{ type: "text", text: validOverlayResponse }],
    });

    const request = createMockRequest({
      document: mockDocument,
      goal: "What are the key findings?",
      apiKey: "sk-test",
    });
    await POST(request as never);

    const callArgs = mockCreate.mock.calls[0][0];
    const promptContent = callArgs.messages[0].content;
    expect(promptContent).toContain("What are the key findings?");
  });

  it("handles missing arrays gracefully", async () => {
    mockCreate.mockResolvedValue({
      content: [
        {
          type: "text",
          text: JSON.stringify({
            subheadings: [],
          }),
        },
      ],
    });

    const request = createMockRequest({
      document: mockDocument,
      goal: "",
      apiKey: "sk-test",
    });
    const response = await POST(request as never);
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.summaries).toEqual([]);
    expect(data.definitions).toEqual([]);
    expect(data.keyQuotes).toEqual([]);
    expect(data.goalHighlights).toEqual([]);
  });
});
