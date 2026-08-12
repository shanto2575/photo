"use client";

import { useMemo, useState } from "react";
import { Calendar, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { MediaQuery } from "@/types/media";

export const FORMAT_CHIPS = ["jpg", "png", "webp", "gif", "mp4", "mov", "webm"] as const;

const DATE_PRESETS = [
  { value: "all", label: "All dates" },
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "year", label: "This year" },
  { value: "custom", label: "Custom…" },
] as const;

export type DatePreset = (typeof DATE_PRESETS)[number]["value"];

/** Inclusive ISO range for a preset (up to "now" — future uploads stay visible). */
function presetRange(preset: Exclude<DatePreset, "all" | "custom">, now = new Date()) {
  const start = new Date(now);
  if (preset === "today") {
    start.setHours(0, 0, 0, 0);
  } else if (preset === "week") {
    start.setDate(start.getDate() - ((now.getDay() + 6) % 7)); // Monday-first
    start.setHours(0, 0, 0, 0);
  } else if (preset === "month") {
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
  } else {
    start.setMonth(0, 1);
    start.setHours(0, 0, 0, 0);
  }
  return { from: start.toISOString(), to: now.toISOString() };
}

/**
 * Filter bar: type tabs, format chips and date presets + custom range.
 * Emits partial MediaQuery updates; page/owner scoping stays with the page.
 */
export function MediaFilters({
  value,
  onChange,
  showTypeTabs = true,
}: {
  value: MediaQuery;
  onChange: (next: Partial<MediaQuery>) => void;
  showTypeTabs?: boolean;
}) {
  const activeType = value.type ?? (value.favorite ? "favorites" : "all");
  const activeFormats = value.formats ?? [];

  // Match the current range against the computed presets so the popover shows
  // "Today"/"Week"/… instead of falling back to "Custom" on every render.
  const activeDate = useMemo<DatePreset>(() => {
    const dateFrom = value.dateFrom;
    const dateTo = value.dateTo;
    if (!dateFrom && !dateTo) return "all";
    for (const preset of ["today", "week", "month", "year"] as const) {
      const { from, to } = presetRange(preset);
      if (dateFrom === from && dateTo === to) return preset;
    }
    return "custom";
  }, [value.dateFrom, value.dateTo]);

  const toggleFormat = (format: string) => {
    const next = activeFormats.includes(format)
      ? activeFormats.filter((f) => f !== format)
      : [...activeFormats, format];
    onChange({
      ...(next.length > 0 ? { formats: next } : { formats: undefined }),
    });
  };

  const setType = (type: string) => {
    if (type === "favorites") onChange({ type: undefined, favorite: true });
    else if (type === "all") onChange({ type: undefined, favorite: undefined });
    else onChange({ type: type as "image" | "video", favorite: undefined });
  };

  const setPreset = (preset: DatePreset) => {
    if (preset === "all") {
      onChange({ dateFrom: undefined, dateTo: undefined });
      return;
    }
    if (preset === "custom") return; // dates chosen in the popover directly
    const { from, to } = presetRange(preset);
    onChange({ dateFrom: from, dateTo: to });
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      {showTypeTabs && (
        <Tabs value={activeType} onValueChange={setType}>
          <TabsList className="h-9">
            <TabsTrigger value="all" className="px-3 text-xs">
              All
            </TabsTrigger>
            <TabsTrigger value="image" className="px-3 text-xs">
              Images
            </TabsTrigger>
            <TabsTrigger value="video" className="px-3 text-xs">
              Videos
            </TabsTrigger>
            <TabsTrigger value="favorites" className="px-3 text-xs">
              Favorites
            </TabsTrigger>
          </TabsList>
        </Tabs>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        {FORMAT_CHIPS.map((format) => (
          <Button
            key={format}
            type="button"
            size="sm"
            variant={activeFormats.includes(format) ? "default" : "outline"}
            className="h-7 rounded-full px-2.5 text-xs"
            onClick={() => toggleFormat(format)}
          >
            {format.toUpperCase()}
          </Button>
        ))}
      </div>

      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className="h-9 gap-2 text-xs">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            {DATE_PRESETS.find((d) => d.value === activeDate)?.label ?? "Custom"}
            {(value.dateFrom || value.dateTo) && (
              <X
                className="h-3.5 w-3.5 opacity-60 hover:opacity-100"
                aria-hidden="true"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange({ dateFrom: undefined, dateTo: undefined });
                }}
              />
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-72">
          <div className="flex flex-col gap-3">
            <Select value={activeDate} onValueChange={setPreset}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Date range" />
              </SelectTrigger>
              <SelectContent>
                {DATE_PRESETS.map((d) => (
                  <SelectItem key={d.value} value={d.value}>
                    {d.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {activeDate === "custom" && (
              <CustomRange value={value} onChange={onChange} />
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

function CustomRange({
  value,
  onChange,
}: {
  value: MediaQuery;
  onChange: (next: Partial<MediaQuery>) => void;
}) {
  const [fromInput, setFromInput] = useState(value.dateFrom?.slice(0, 10) ?? "");
  const [toInput, setToInput] = useState(value.dateTo?.slice(0, 10) ?? "");
  const [prevFrom, setPrevFrom] = useState(value.dateFrom);
  const [prevTo, setPrevTo] = useState(value.dateTo);

  // Keep the local inputs in sync when the applied range changes elsewhere
  // (presets, clear button) by adjusting state during render.
  if (value.dateFrom !== prevFrom) {
    setPrevFrom(value.dateFrom);
    setFromInput(value.dateFrom?.slice(0, 10) ?? "");
  }
  if (value.dateTo !== prevTo) {
    setPrevTo(value.dateTo);
    setToInput(value.dateTo?.slice(0, 10) ?? "");
  }

  const apply = (kind: "from" | "to", raw: string) => {
    if (kind === "from") setFromInput(raw);
    else setToInput(raw);
    if (!raw) {
      onChange(kind === "from" ? { dateFrom: undefined } : { dateTo: undefined });
      return;
    }
    const iso = `${raw}T00:00:00.000Z`;
    onChange(kind === "from" ? { dateFrom: iso } : { dateTo: iso });
  };

  return (
    <div className="flex items-center gap-2">
      <Input
        type="date"
        aria-label="From date"
        value={fromInput}
        max={toInput || undefined}
        onChange={(e) => apply("from", e.target.value)}
      />
      <span className="text-xs text-muted-foreground">→</span>
      <Input
        type="date"
        aria-label="To date"
        value={toInput}
        min={fromInput || undefined}
        onChange={(e) => apply("to", e.target.value)}
      />
    </div>
  );
}