"use client";

import { useEditorStore } from "@/stores/editor-store";
import { cn, formatDuration } from "@/lib/utils";
import { useState } from "react";

export function TimelineEditor({ onSelect }: { onSelect: (id: string) => void }) {
  const { scenes, selectedId, zoom, setZoom, reorder, updateSceneLocal } = useEditorStore();
  const [dragFrom, setDragFrom] = useState<number | null>(null);

  const total = scenes.reduce((s, sc) => s + sc.duration, 0);

  return (
    <div className="glass rounded-2xl p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="text-sm font-medium text-white">
          Timeline · {formatDuration(total)} total
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <button className="rounded-lg bg-white/5 px-2 py-1" onClick={() => setZoom(Math.max(4, zoom - 2))}>
            -
          </button>
          <span>Zoom {zoom}</span>
          <button className="rounded-lg bg-white/5 px-2 py-1" onClick={() => setZoom(Math.min(40, zoom + 2))}>
            +
          </button>
        </div>
      </div>
      <div className="overflow-x-auto pb-2">
        <div className="flex min-w-full gap-2" style={{ width: Math.max(600, total * zoom) }}>
          {scenes.map((scene, index) => (
            <div
              key={scene.id}
              draggable
              onDragStart={() => setDragFrom(index)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragFrom == null || dragFrom === index) return;
                reorder(dragFrom, index);
                setDragFrom(null);
              }}
              onClick={() => onSelect(scene.id)}
              className={cn(
                "relative h-24 shrink-0 cursor-pointer overflow-hidden rounded-xl border px-3 py-2 transition",
                selectedId === scene.id
                  ? "border-cyan-300/60 bg-cyan-400/15"
                  : "border-white/10 bg-white/5 hover:border-white/25"
              )}
              style={{ width: Math.max(96, scene.duration * zoom) }}
            >
              <div className="truncate text-xs font-medium text-white">{scene.title}</div>
              <div className="mt-1 text-[10px] text-slate-400">{formatDuration(scene.duration)}</div>
              <div className="mt-2 text-[10px] uppercase tracking-wide text-slate-500">
                {scene.status}
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(0.1, scene.duration - 0.1)}
                step={0.1}
                className="absolute bottom-1 left-2 right-2 h-1"
                title="Trim start"
                onClick={(e) => e.stopPropagation()}
                onChange={(e) =>
                  updateSceneLocal(scene.id, { startTime: Number(e.target.value) })
                }
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
