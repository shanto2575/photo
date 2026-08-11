"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Maximize, Minimize, Plus, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MediaItem } from "@/types/media";

const ZOOM_STEPS = [1, 1.5, 2, 3, 4];

export function ImageViewer({ item }: { item: MediaItem }) {
  const [fullLoaded, setFullLoaded] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [fullscreen, setFullscreen] = useState(false);
  const drag = useRef<{ startX: number; startY: number; px: number; py: number } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onFsChange = () => setFullscreen(document.fullscreenElement === stageRef.current);
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const clampZoom = useCallback((z: number) => {
    const next = Math.min(ZOOM_STEPS[ZOOM_STEPS.length - 1], Math.max(1, z));
    setZoom(next);
    setPan({ x: 0, y: 0 });
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await stageRef.current?.requestFullscreen();
    }
  }, []);

  const onWheel = useCallback(
    (e: React.WheelEvent) => {
      clampZoom(zoom + (e.deltaY < 0 ? 0.5 : -0.5));
    },
    [clampZoom, zoom],
  );

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (zoom === 1) return;
      drag.current = { startX: e.clientX, startY: e.clientY, px: pan.x, py: pan.y };
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    },
    [pan, zoom],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!drag.current) return;
      setPan({
        x: drag.current.px + (e.clientX - drag.current.startX),
        y: drag.current.py + (e.clientY - drag.current.startY),
      });
    },
    [],
  );

  const onPointerUp = useCallback(() => {
    drag.current = null;
  }, []);

  const zoomIdx = ZOOM_STEPS.findIndex((z) => z === zoom);
  const canZoomIn = zoom < ZOOM_STEPS[ZOOM_STEPS.length - 1];
  const canZoomOut = zoom > 1;

  return (
    <div
      ref={stageRef}
      className="flex h-full w-full items-center justify-center overflow-hidden bg-black"
      onWheel={onWheel}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onDoubleClick={() => clampZoom(zoom === 1 ? 2 : 1)}
      style={{ cursor: zoom > 1 ? "grab" : "default", touchAction: "none" }}
    >
      {/* eslint-disable @next/next/no-img-element */}
      <img
        src={item.url}
        alt={item.originalName}
        onLoad={() => setFullLoaded(true)}
        className={`max-h-full max-w-full select-none object-contain transition-transform duration-150 ${
          fullLoaded ? "opacity-100" : "opacity-0"
        }`}
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
        }}
      />
      {!fullLoaded && (
        <img
          src={item.thumbnailUrl}
          alt=""
          aria-hidden
          className="max-h-full max-w-full object-contain opacity-60"
        />
      )}
      {/* eslint-enable @next/next/no-img-element */}

      <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-black/60 p-1 text-white">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-white hover:bg-white/20"
          onClick={() => clampZoom(zoom - 0.5)}
          disabled={!canZoomOut}
          aria-label="Zoom out"
        >
          <Minus className="h-4 w-4" />
        </Button>
        <span className="min-w-10 text-center text-xs tabular-nums">{Math.round(zoom * 100)}%</span>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-white hover:bg-white/20"
          onClick={() => clampZoom(zoom + 0.5)}
          disabled={!canZoomIn}
          aria-label="Zoom in"
        >
          <Plus className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-white hover:bg-white/20"
          onClick={() => void toggleFullscreen()}
          aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
        >
          {fullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
        </Button>
      </div>
      <span className="sr-only">{zoomIdx >= 0 ? `Zoom ${Math.round(zoom * 100)}%` : ""}</span>
    </div>
  );
}