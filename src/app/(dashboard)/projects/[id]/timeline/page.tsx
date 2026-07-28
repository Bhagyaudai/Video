"use client";

import { useCallback, useEffect } from "react";
import { useParams } from "next/navigation";
import { Topbar } from "@/components/layout/topbar";
import { TimelineEditor } from "@/components/editor/timeline-editor";
import { useEditorStore } from "@/stores/editor-store";
import { Card, CardContent } from "@/components/ui/card";

export default function TimelinePage() {
  const params = useParams<{ id: string }>();
  const { setScenes, selectScene, scenes, selectedId } = useEditorStore();

  const load = useCallback(async () => {
    const res = await fetch(`/api/projects/${params.id}`);
    const data = await res.json();
    if (res.ok) setScenes(data.project.scenes || []);
  }, [params.id, setScenes]);

  useEffect(() => {
    load();
  }, [load]);

  const selected = scenes.find((s) => s.id === selectedId);

  return (
    <div>
      <Topbar title="Timeline" subtitle="Drag clips, inspect timing, preview selections" />
      <TimelineEditor onSelect={selectScene} />
      <Card className="mt-4">
        <CardContent className="p-5 text-sm text-slate-300">
          {selected ? (
            <div>
              Selected <span className="text-white">{selected.title}</span> · {selected.duration.toFixed(1)}s
              · {selected.status}
            </div>
          ) : (
            <div className="text-slate-500">Select a clip to inspect details.</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
