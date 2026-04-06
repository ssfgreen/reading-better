import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock pdfjs-dist
vi.mock("pdfjs-dist/legacy/build/pdf.mjs", () => ({
  getDocument: vi.fn(),
  GlobalWorkerOptions: { workerSrc: "" },
}));

// Mock Anthropic SDK
vi.mock("@anthropic-ai/sdk", () => {
  return {
    default: class MockAnthropic {
      messages = {
        create: vi.fn().mockResolvedValue({
          content: [
            {
              type: "text",
              text: JSON.stringify({
                quality: "good",
                title: "Test Document",
                notes: "",
              }),
            },
          ],
        }),
      };
    },
  };
});

import { POST } from "../../app/api/extract/route";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

const mockGetDocument = vi.mocked(getDocument);

function createMockFile(name: string, content: string = "test") {
  const buffer = new TextEncoder().encode(content).buffer;
  return {
    name,
    type: "application/pdf",
    arrayBuffer: () => Promise.resolve(buffer),
  };
}

function createFormDataRequest(fields: Record<string, unknown>): Request {
  const store = new Map<string, unknown>();
  for (const [key, value] of Object.entries(fields)) {
    store.set(key, value);
  }
  const mockFormData = {
    get: (key: string) => store.get(key) ?? null,
  };
  return {
    formData: () => Promise.resolve(mockFormData),
  } as unknown as Request;
}

describe("POST /api/extract", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 400 when no file is provided", async () => {
    const request = createFormDataRequest({ apiKey: "sk-test" });
    const response = await POST(request as never);
    const data = await response.json();
    expect(response.status).toBe(400);
    expect(data.error).toBe("No file provided");
  });

  it("returns 400 when no API key is provided", async () => {
    const file = createMockFile("test.pdf");
    const request = createFormDataRequest({ file });
    const response = await POST(request as never);
    const data = await response.json();
    expect(response.status).toBe(400);
    expect(data.error).toBe("No API key provided");
  });

  it("returns 422 when PDF has insufficient text", async () => {
    const file = createMockFile("test.pdf");
    const request = createFormDataRequest({ file, apiKey: "sk-test" });

    mockGetDocument.mockReturnValue({
      promise: Promise.resolve({
        numPages: 1,
        getPage: () =>
          Promise.resolve({
            getTextContent: () =>
              Promise.resolve({ items: [{ str: "short" }] }),
          }),
      }),
    } as never);

    const response = await POST(request as never);
    const data = await response.json();
    expect(response.status).toBe(422);
    expect(data.error).toContain("Could not extract meaningful text");
  });

  it("returns extracted document for valid PDF", async () => {
    const longText = "A".repeat(100);
    const file = createMockFile("test.pdf");
    const request = createFormDataRequest({ file, apiKey: "sk-test" });

    mockGetDocument.mockReturnValue({
      promise: Promise.resolve({
        numPages: 1,
        getPage: () =>
          Promise.resolve({
            getTextContent: () =>
              Promise.resolve({
                items: [
                  { str: `${longText} paragraph one content here.` },
                  { str: `${longText} paragraph two content here.` },
                  { str: `${longText} paragraph three content here.` },
                ],
              }),
          }),
      }),
    } as never);

    const response = await POST(request as never);
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.title).toBe("Test Document");
    expect(data.sections).toBeDefined();
    expect(data.extractionQuality).toBe("good");
  });
});
