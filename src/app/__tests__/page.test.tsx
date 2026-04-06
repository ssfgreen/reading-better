import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";

// Mock next/navigation
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}));

// Mock localStorage
const store: Record<string, string> = {};
const localStorageMock = {
  getItem: vi.fn((key: string) => store[key] || null),
  setItem: vi.fn((key: string, value: string) => {
    store[key] = value;
  }),
  clear: () => {
    Object.keys(store).forEach((k) => delete store[k]);
  },
};
Object.defineProperty(window, "localStorage", { value: localStorageMock });
Object.defineProperty(window, "sessionStorage", { value: localStorageMock });

import Home from "../../app/page";

describe("Home page", () => {
  beforeEach(() => {
    localStorageMock.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders the title", () => {
    render(<Home />);
    expect(screen.getByText("Reading Better")).toBeInTheDocument();
  });

  it("renders the description", () => {
    render(<Home />);
    expect(
      screen.getByText(/AI-powered reading overlays/)
    ).toBeInTheDocument();
  });

  it("renders API key input", () => {
    render(<Home />);
    const inputs = screen.getAllByPlaceholderText("sk-ant-...");
    expect(inputs.length).toBeGreaterThanOrEqual(1);
  });

  it("renders reading goal textarea", () => {
    render(<Home />);
    const textareas = screen.getAllByPlaceholderText(/research questions/);
    expect(textareas.length).toBeGreaterThanOrEqual(1);
  });

  it("renders file upload area", () => {
    render(<Home />);
    expect(screen.getByText("Drop a PDF here")).toBeInTheDocument();
  });

  it("renders submit button", () => {
    render(<Home />);
    const buttons = screen.getAllByRole("button", { name: /Analyze & Read/i });
    expect(buttons.length).toBeGreaterThanOrEqual(1);
  });

  it("submit button is disabled without a file", () => {
    render(<Home />);
    const buttons = screen.getAllByRole("button", { name: /Analyze & Read/i });
    expect(buttons[0]).toBeDisabled();
  });

  it("shows error for non-PDF file type", () => {
    render(<Home />);
    const input = document.getElementById("file-input") as HTMLInputElement;
    const file = new File(["content"], "test.txt", { type: "text/plain" });
    fireEvent.change(input, { target: { files: [file] } });
    expect(screen.getByText("Please upload a PDF file")).toBeInTheDocument();
  });

  it("accepts PDF files", () => {
    render(<Home />);
    const input = document.getElementById("file-input") as HTMLInputElement;
    const file = new File(["content"], "test.pdf", {
      type: "application/pdf",
    });
    fireEvent.change(input, { target: { files: [file] } });
    expect(screen.getByText("test.pdf")).toBeInTheDocument();
  });

  it("allows typing in the goal field", () => {
    render(<Home />);
    const textareas = screen.getAllByPlaceholderText(/research questions/);
    fireEvent.change(textareas[0], {
      target: { value: "What are the key findings?" },
    });
    expect(textareas[0]).toHaveValue("What are the key findings?");
  });

  it("shows API key privacy note", () => {
    render(<Home />);
    expect(
      screen.getByText(/stored locally and never sent to our servers/)
    ).toBeInTheDocument();
  });
});
