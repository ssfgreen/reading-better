import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { SettingsPanel } from "../settings-panel";
import { DEFAULT_SETTINGS } from "@/lib/types";

describe("SettingsPanel", () => {
  const defaultProps = {
    settings: DEFAULT_SETTINGS,
    onChange: vi.fn(),
    open: true,
    onToggle: vi.fn(),
    hasGoal: false,
  };

  afterEach(() => cleanup());

  it("renders settings header when open", () => {
    render(<SettingsPanel {...defaultProps} />);
    expect(screen.getByText("Settings")).toBeInTheDocument();
  });

  it("renders only gear button when closed", () => {
    const { container } = render(
      <SettingsPanel {...defaultProps} open={false} />
    );
    // Should render only a button, not the full panel
    expect(container.querySelector("button")).toBeInTheDocument();
    expect(
      container.querySelector(
        ".fixed.top-0" // the full panel class
      )
    ).not.toBeInTheDocument();
  });

  it("renders all overlay toggles", () => {
    const { container } = render(<SettingsPanel {...defaultProps} />);
    const text = container.textContent || "";
    expect(text).toContain("Subheadings");
    expect(text).toContain("Summaries");
    expect(text).toContain("Definitions");
    expect(text).toContain("Key Quotes");
  });

  it("does not show goal toggle when hasGoal is false", () => {
    const { container } = render(
      <SettingsPanel {...defaultProps} hasGoal={false} />
    );
    expect(container.textContent).not.toContain("Goal Highlights");
  });

  it("shows goal toggle when hasGoal is true", () => {
    const { container } = render(
      <SettingsPanel {...defaultProps} hasGoal={true} />
    );
    expect(container.textContent).toContain("Goal Highlights");
  });

  it("renders font size display", () => {
    const { container } = render(<SettingsPanel {...defaultProps} />);
    expect(container.textContent).toContain(`${DEFAULT_SETTINGS.fontSize}px`);
  });

  it("renders line height display", () => {
    const { container } = render(<SettingsPanel {...defaultProps} />);
    expect(container.textContent).toContain(
      DEFAULT_SETTINGS.lineHeight.toFixed(1)
    );
  });

  it("renders letter spacing display", () => {
    const { container } = render(<SettingsPanel {...defaultProps} />);
    expect(container.textContent).toContain(
      `${DEFAULT_SETTINGS.letterSpacing.toFixed(2)}em`
    );
  });

  it("renders font selector", () => {
    render(<SettingsPanel {...defaultProps} />);
    expect(screen.getByText("Font")).toBeInTheDocument();
  });
});
