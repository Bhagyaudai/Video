"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useEditorStore } from "@/stores/editor-store";
import { TimelineEditor } from "@/components/editor/timeline-editor";

export default function EditorPage() {
  const params = useParams<{ id: string }>();
  const { scenes, selectedId, setScenes, selectScene, updateSceneLocal } = useEditorStore();
  const [prompt, setPrompt] = useState("");
  const [finalUrl, setFinalUrl] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/projects/${params.id}`);
    const data = await res.json();
    if (!res.ok) return;
    setScenes(
      (data.project.scenes || []).map((s: {
        id: string;
        title: string;
        order: number;
        startTime: number;
        endTime: number;
        duration: number;
        prompt: string;
        status: string;
        outputUrl?: string;
        emotion?: string;
      }) => ({ ...s }))
    );
    setFinalUrl(data.project.finalVideoUrl || null);
  }, [params.id, setScenes]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const scene = scenes.find((s) => s.id === selectedId);
    setPrompt(scene?.prompt || "");
  }, [selectedId, scenes]);

  async function savePrompt() {
    if (!selectedId) return;
    const res = await fetch(`/api/projects/${params.id}/scenes/${selectedId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
    });
    if (!res.ok) return toast.error("Failed to save prompt");
    updateSceneLocal(selectedId, { prompt });
    toast.success("Prompt saved");
  }

  async function regenerate() {
    if (!selectedId) return;
    const res = await fetch(`/api/projects/${params.id}/scenes/${selectedId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "regenerate" }),
    });
    const data = await res.json();
    if (!res.ok) return toast.error(data.error || "Failed");
    toast.success("Regeneration queued");
    load();
  }

  async function sceneAction(action: "duplicate" | "split" | "delete") {
    if (!selectedId) return;
    if (action === "delete") {
      const res = await fetch(`/api/projects/${params.id}/scenes/${selectedId}`, {
        method: "DELETE",
      });
      if (!res.ok) return toast.error("Delete failed");
      selectScene(null);
      load();
      return;
    }
    const res = await fetch(`/api/projects/${params.id}/scenes/${selectedId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (!res.ok) return toast.error("Action failed");
    load();
  }

  async function autosave() {
    await fetch(`/api/projects/${params.id}/editor`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "autosave",
        editorState: { scenes, selectedId },
      }),
    });
  }

  async function undoRedo(action: "undo" | "redo") {
    const res = await fetch(`/api/projects/${params.id}/editor`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await res.json();
    if (!res.ok) return toast.error(data.error || "Failed");
    if (data.project?.editorState?.scenes) {
      setScenes(data.project.editorState.scenes);
      selectScene(data.project.editorState.selectedId || null);
    }
  }

  const selected = scenes.find((s) => s.id === selectedId);

  return (
    <div>
      <Topbar title="Scene Editor" subtitle="Trim, split, regenerate, and preview" />
      <div className="mb-4 flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => undoRedo("undo")}>
          Undo
        </Button>
        <Button variant="secondary" onClick={() => undoRedo("redo")}>
          Redo
        </Button>
        <Button variant="outline" onClick={autosave}>
          Autosave
        </Button>
        <Button variant="outline" onClick={() => sceneAction("duplicate")} disabled={!selectedId}>
          Duplicate
        </Button>
        <Button variant="outline" onClick={() => sceneAction("split")} disabled={!selectedId}>
          Split
        </Button>
        <Button variant="destructive" onClick={() => sceneAction("delete")} disabled={!selectedId}>
          Delete
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Preview</CardTitle>
          </CardHeader>
          <CardContent>
            {selected?.outputUrl || finalUrl ? (
              <video
                key={selected?.outputUrl || finalUrl || "v"}
                className="aspect-video w-full rounded-2xl bg-black"
                src={selected?.outputUrl || finalUrl || undefined}
                controls
              />
            ) : (
              <div className="flex aspect-video items-center justify-center rounded-2xl bg-black/40 text-slate-500">
                Select a generated scene to preview
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Scene prompt</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {selected ? (
              <>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-white">{selected.title}</span>
                  <Badge>{selected.status}</Badge>
                </div>
                <Textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={10} />
                <div className="flex gap-2">
                  <Button onClick={savePrompt}>Save prompt</Button>
                  <Button variant="secondary" onClick={regenerate}>
                    Regenerate
                  </Button>
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-500">Select a clip on the timeline.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4">
        <TimelineEditor onSelect={(id) => selectScene(id)} />
      </div>
    </div>
  );
}
