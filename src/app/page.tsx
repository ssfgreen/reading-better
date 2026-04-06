"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Upload, FileText, Key, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Home() {
  const router = useRouter();
  const [apiKey, setApiKey] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [goal, setGoal] = useState("");
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Load saved API key on mount
  useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("anthropic-api-key");
      if (saved) setApiKey(saved);
    }
  });

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped?.type === "application/pdf") {
      setFile(dropped);
      setError("");
    } else {
      setError("Please upload a PDF file");
    }
  }, []);

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const selected = e.target.files?.[0];
      if (selected?.type === "application/pdf") {
        setFile(selected);
        setError("");
      } else {
        setError("Please upload a PDF file");
      }
    },
    []
  );

  const handleSubmit = async () => {
    if (!file) {
      setError("Please upload a PDF file");
      return;
    }
    if (!apiKey.trim()) {
      setError("Please enter your Anthropic API key");
      return;
    }

    setLoading(true);
    setError("");

    // Save API key
    localStorage.setItem("anthropic-api-key", apiKey);

    try {
      // Step 1: Extract PDF content
      const formData = new FormData();
      formData.append("file", file);
      formData.append("apiKey", apiKey);

      const extractRes = await fetch("/api/extract", {
        method: "POST",
        body: formData,
      });

      if (!extractRes.ok) {
        const data = await extractRes.json();
        throw new Error(data.error || "Failed to extract PDF");
      }

      const document = await extractRes.json();

      // Store in sessionStorage for the reader page
      sessionStorage.setItem("extracted-document", JSON.stringify(document));
      sessionStorage.setItem("reading-goal", goal);

      router.push("/reader");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col flex-1 items-center justify-center px-4">
      <main className="w-full max-w-xl flex flex-col gap-8 py-16">
        {/* Header */}
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">
            Reading Better
          </h1>
          <p className="text-muted text-base">
            Upload a document and get AI-powered reading overlays — margin
            subheadings, summaries, definitions, and highlights — to help you
            read faster.
          </p>
        </div>

        {/* API Key */}
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium flex items-center gap-2">
            <Key className="w-4 h-4" />
            Anthropic API Key
          </label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="sk-ant-..."
            className="h-10 rounded-lg border border-border bg-surface px-3 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
          />
          <p className="text-xs text-muted">
            Your key is stored locally and never sent to our servers — only to
            Anthropic&apos;s API directly.
          </p>
        </div>

        {/* Reading Goal */}
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium">
            Reading Goal{" "}
            <span className="text-muted font-normal">(optional)</span>
          </label>
          <textarea
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="e.g. What are the research questions, methods, and key findings in this paper?"
            rows={3}
            className="rounded-lg border border-border bg-surface px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-accent/30"
          />
          <p className="text-xs text-muted">
            The AI will highlight sections that address your specific question
            and add explanatory comments in the margins.
          </p>
        </div>

        {/* File Upload */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`relative flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-10 transition-colors cursor-pointer ${
            dragging
              ? "border-accent bg-accent-light/30"
              : file
              ? "border-green-400 bg-green-50 dark:bg-green-950/20"
              : "border-border hover:border-muted"
          }`}
          onClick={() => document.getElementById("file-input")?.click()}
        >
          <input
            id="file-input"
            type="file"
            accept=".pdf"
            onChange={handleFileSelect}
            className="hidden"
          />
          {file ? (
            <>
              <FileText className="w-8 h-8 text-green-600" />
              <div className="text-center">
                <p className="text-sm font-medium">{file.name}</p>
                <p className="text-xs text-muted">
                  {(file.size / 1024 / 1024).toFixed(1)} MB — Click or drop to
                  replace
                </p>
              </div>
            </>
          ) : (
            <>
              <Upload className="w-8 h-8 text-muted" />
              <div className="text-center">
                <p className="text-sm font-medium">Drop a PDF here</p>
                <p className="text-xs text-muted">or click to browse</p>
              </div>
            </>
          )}
        </div>

        {/* Error */}
        {error && (
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        )}

        {/* Submit */}
        <Button
          size="lg"
          onClick={handleSubmit}
          disabled={loading || !file}
          className="w-full"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Processing document...
            </>
          ) : (
            "Analyze & Read"
          )}
        </Button>
      </main>
    </div>
  );
}
