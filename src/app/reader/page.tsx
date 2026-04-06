"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SettingsPanel } from "@/components/settings-panel";
import { DocumentSectionView } from "@/components/document-section";
import type {
  ExtractedDocument,
  OverlayData,
  ReaderSettings,
} from "@/lib/types";
import { DEFAULT_SETTINGS } from "@/lib/types";

const FONT_MAP: Record<string, string> = {
  system: "system-ui, sans-serif",
  georgia: "'Georgia', serif",
  opendyslexic: "'OpenDyslexic', sans-serif",
  lexend: "'Lexend', sans-serif",
  atkinson: "'Atkinson Hyperlegible', sans-serif",
};

export default function ReaderPage() {
  const router = useRouter();
  const [document, setDocument] = useState<ExtractedDocument | null>(null);
  const [overlays, setOverlays] = useState<OverlayData | null>(null);
  const [settings, setSettings] = useState<ReaderSettings>(DEFAULT_SETTINGS);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const [goal, setGoal] = useState("");

  const analyzeDocument = useCallback(
    async (doc: ExtractedDocument, readingGoal: string) => {
      setAnalyzing(true);
      const apiKey = localStorage.getItem("anthropic-api-key");
      if (!apiKey) {
        setError("API key not found. Please go back and enter it.");
        setAnalyzing(false);
        return;
      }

      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            document: doc,
            goal: readingGoal,
            apiKey,
          }),
        });

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Analysis failed");
        }

        const overlayData = (await res.json()) as OverlayData;
        setOverlays(overlayData);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to analyze document"
        );
      } finally {
        setAnalyzing(false);
      }
    },
    []
  );

  // Load document from sessionStorage
  useEffect(() => {
    const docJson = sessionStorage.getItem("extracted-document");
    const savedGoal = sessionStorage.getItem("reading-goal") || "";

    if (!docJson) {
      router.push("/");
      return;
    }

    try {
      const doc = JSON.parse(docJson) as ExtractedDocument;
      setDocument(doc);
      setGoal(savedGoal);
      setLoading(false);

      // Trigger analysis
      analyzeDocument(doc, savedGoal);
    } catch {
      setError("Failed to load document");
      setLoading(false);
    }
  }, [router, analyzeDocument]);

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-muted" />
      </div>
    );
  }

  if (!document) return null;

  const fontFamily = FONT_MAP[settings.fontFamily] || FONT_MAP.lexend;

  return (
    <div className="flex flex-col flex-1 min-h-screen">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-surface/80 backdrop-blur-sm border-b border-border px-4 py-3">
        <div className="max-w-[1200px] mx-auto flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/")}
            className="gap-1"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>

          <div className="flex-1 min-w-0">
            <h1 className="text-sm font-semibold truncate">
              {document.title}
            </h1>
            {goal && (
              <p className="text-xs text-muted truncate">Goal: {goal}</p>
            )}
          </div>

          {/* Quality badge */}
          {document.extractionQuality !== "good" && (
            <div className="flex items-center gap-1.5 text-xs text-amber-600 bg-amber-50 dark:bg-amber-950/30 px-2.5 py-1 rounded-full">
              <AlertTriangle className="w-3 h-3" />
              {document.extractionQuality === "fair"
                ? "Fair extraction"
                : "Poor extraction"}
            </div>
          )}

          {analyzing && (
            <div className="flex items-center gap-2 text-xs text-muted">
              <Loader2 className="w-3 h-3 animate-spin" />
              Analyzing...
            </div>
          )}
        </div>
      </header>

      {/* Error */}
      {error && (
        <div className="max-w-[1200px] mx-auto px-4 py-3">
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        </div>
      )}

      {/* Document Content */}
      <main
        className="flex-1 max-w-[1200px] mx-auto w-full px-4 py-8"
        style={{
          fontFamily,
          fontSize: `${settings.fontSize}px`,
          lineHeight: settings.lineHeight,
          letterSpacing: `${settings.letterSpacing}em`,
        }}
      >
        {document.sections.map((section) => {
          const subheading = overlays?.subheadings.find(
            (s) => s.sectionId === section.id
          );
          const summary = overlays?.summaries.find(
            (s) => s.sectionId === section.id
          );
          const definitions =
            overlays?.definitions.filter((d) => d.sectionId === section.id) ||
            [];
          const keyQuotes =
            overlays?.keyQuotes.filter((q) => q.sectionId === section.id) || [];
          const goalHighlights =
            overlays?.goalHighlights.filter(
              (g) => g.sectionId === section.id
            ) || [];

          return (
            <DocumentSectionView
              key={section.id}
              section={section}
              subheading={subheading}
              summary={summary}
              definitions={definitions}
              keyQuotes={keyQuotes}
              goalHighlights={goalHighlights}
              settings={settings}
            />
          );
        })}
      </main>

      {/* Settings Panel */}
      <SettingsPanel
        settings={settings}
        onChange={setSettings}
        open={settingsOpen}
        onToggle={() => setSettingsOpen(!settingsOpen)}
        hasGoal={!!goal}
      />
    </div>
  );
}
