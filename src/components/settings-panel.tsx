"use client";

import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Settings, X } from "lucide-react";
import type { ReaderSettings } from "@/lib/types";

interface SettingsPanelProps {
  settings: ReaderSettings;
  onChange: (settings: ReaderSettings) => void;
  open: boolean;
  onToggle: () => void;
  hasGoal: boolean;
}

const FONT_OPTIONS = [
  { value: "system", label: "System Default" },
  { value: "lexend", label: "Lexend" },
  { value: "atkinson", label: "Atkinson Hyperlegible" },
  { value: "georgia", label: "Georgia (Serif)" },
  { value: "opendyslexic", label: "OpenDyslexic" },
];

export function SettingsPanel({
  settings,
  onChange,
  open,
  onToggle,
  hasGoal,
}: SettingsPanelProps) {
  const update = (partial: Partial<ReaderSettings>) => {
    onChange({ ...settings, ...partial });
  };

  const updateOverlay = (key: keyof ReaderSettings["overlays"], val: boolean) => {
    onChange({
      ...settings,
      overlays: { ...settings.overlays, [key]: val },
    });
  };

  if (!open) {
    return (
      <Button
        variant="outline"
        size="icon"
        onClick={onToggle}
        className="fixed top-4 right-4 z-50 rounded-full shadow-md"
      >
        <Settings className="w-4 h-4" />
      </Button>
    );
  }

  return (
    <div className="fixed top-0 right-0 z-50 h-full w-80 bg-surface border-l border-border shadow-xl overflow-y-auto">
      <div className="p-5 flex flex-col gap-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            Settings
          </h2>
          <Button variant="ghost" size="icon" onClick={onToggle}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Font */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-medium text-muted uppercase tracking-wide">
            Font
          </label>
          <Select
            value={settings.fontFamily}
            onValueChange={(v) =>
              update({ fontFamily: v as ReaderSettings["fontFamily"] })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FONT_OPTIONS.map((f) => (
                <SelectItem key={f.value} value={f.value}>
                  {f.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Font Size */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-muted uppercase tracking-wide">
              Font Size
            </label>
            <span className="text-xs text-muted">{settings.fontSize}px</span>
          </div>
          <Slider
            value={[settings.fontSize]}
            onValueChange={([v]) => update({ fontSize: v })}
            min={14}
            max={28}
            step={1}
          />
        </div>

        {/* Line Height */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-muted uppercase tracking-wide">
              Line Height
            </label>
            <span className="text-xs text-muted">
              {settings.lineHeight.toFixed(1)}
            </span>
          </div>
          <Slider
            value={[settings.lineHeight * 10]}
            onValueChange={([v]) => update({ lineHeight: v / 10 })}
            min={12}
            max={30}
            step={1}
          />
        </div>

        {/* Letter Spacing */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-muted uppercase tracking-wide">
              Letter Spacing
            </label>
            <span className="text-xs text-muted">
              {settings.letterSpacing.toFixed(2)}em
            </span>
          </div>
          <Slider
            value={[settings.letterSpacing * 100]}
            onValueChange={([v]) => update({ letterSpacing: v / 100 })}
            min={-2}
            max={10}
            step={1}
          />
        </div>

        {/* Separator */}
        <div className="h-px bg-border" />

        {/* Overlay Toggles */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted uppercase tracking-wide mb-2">
            Overlay Layers
          </label>

          <ToggleRow
            label="Subheadings"
            color="bg-margin-subheading"
            checked={settings.overlays.subheadings}
            onChange={(v) => updateOverlay("subheadings", v)}
          />
          <ToggleRow
            label="Summaries"
            color="bg-margin-summary"
            checked={settings.overlays.summaries}
            onChange={(v) => updateOverlay("summaries", v)}
          />
          <ToggleRow
            label="Definitions"
            color="bg-margin-definition"
            checked={settings.overlays.definitions}
            onChange={(v) => updateOverlay("definitions", v)}
          />
          <ToggleRow
            label="Key Quotes"
            color="bg-[#d97706]"
            checked={settings.overlays.keyQuotes}
            onChange={(v) => updateOverlay("keyQuotes", v)}
          />
          {hasGoal && (
            <ToggleRow
              label="Goal Highlights"
              color="bg-margin-goal"
              checked={settings.overlays.goalHighlights}
              onChange={(v) => updateOverlay("goalHighlights", v)}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  color,
  checked,
  onChange,
}: {
  label: string;
  color: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between py-2">
      <div className="flex items-center gap-2">
        <div className={`w-2.5 h-2.5 rounded-full ${color}`} />
        <span className="text-sm">{label}</span>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
