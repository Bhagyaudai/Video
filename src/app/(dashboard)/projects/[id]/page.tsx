"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type Project = {
  id: string;
  title: string;
  status: string;
  progress: number;
  prompt?: string | null;
  lyrics?: string | null;
  story?: string | null;
  provider: string;
  finalVideoUrl?: string | null;
  musicAnalysis?: { bpm?: number; duration?: number; chapters?: unknown[] } | null;
  scenes: Array<{
    id: string;
    title: string;
    status: string;
    duration: number;
    emotion?: string | null;
    outputUrl?: string | null;
    prompt: string;
  }>;
  chapters: Array<{ id: string; title: string; type: string; startTime: number; endTime: number }>;
  characters: Array<{ character: { id: string; name: string } }>;
  assets: Array<{ id: string; type: string; name: string; url: string }>;
};

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [lyrics, setLyrics] = useState("");

  const load = useCallback(async () => {
    const res = await fetch(`/api/projects/${params.id}`);
    const data = await res.json();
    if (res.ok) {
      setProject(data.project);
      setPrompt(data.project.prompt || "");
      setLyrics(data.project.lyrics || "");
    }
  }, [params.id]);

  useEffect(() => {
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [load]);

  async function upload(type: string, file: File) {
    setBusy(`upload-${type}`);
    const form = new FormData();
    form.append("file", file);
    form.append("type", type);
    form.append("projectId", params.id);
    const res = await fetch("/api/upload", { method: "POST", body: form });
    const data = await res.json();
    setBusy(null);
    if (!res.ok) return toast.error(data.error || "Upload failed");
    toast.success(`${type} uploaded`);
    load();
  }

  async function saveMeta() {
    setBusy("save");
    const res = await fetch(`/api/projects/${params.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, lyrics }),
    });
    setBusy(null);
    if (!res.ok) return toast.error("Save failed");
    toast.success("Saved");
    load();
  }

  async function run(action: "analyze" | "story" | "generate" | "merge") {
    setBusy(action);
    const res = await fetch(`/api/projects/${params.id}/${action}`, { method: "POST" });
    const data = await res.json();
    setBusy(null);
    if (!res.ok) return toast.error(data.error || `${action} failed`);
    toast.success(`${action} started`);
    load();
  }

  if (!project) {
    return (
      <div>
        <Topbar title="Loading project..." />
        <Card>
          <CardContent className="p-8 text-slate-400">Loading...</CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <Topbar title={project.title} subtitle={`Status: ${project.status}`} />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Badge>{project.provider}</Badge>
        <div className="w-48">
          <Progress value={project.progress} />
        </div>
        <span className="text-xs text-slate-500">{project.progress}%</span>
        <div className="ml-auto flex flex-wrap gap-2">
          <Link href={`/projects/${project.id}/storyboard`}>
            <Button variant="secondary">Storyboard</Button>
          </Link>
          <Link href={`/projects/${project.id}/timeline`}>
            <Button variant="secondary">Timeline</Button>
          </Link>
          <Link href={`/projects/${project.id}/editor`}>
            <Button>Open editor</Button>
          </Link>
        </div>
      </div>

      <Tabs defaultValue="assets">
        <TabsList>
          <TabsTrigger value="assets">Assets</TabsTrigger>
          <TabsTrigger value="story">Story</TabsTrigger>
          <TabsTrigger value="pipeline">Pipeline</TabsTrigger>
          <TabsTrigger value="output">Output</TabsTrigger>
        </TabsList>

        <TabsContent value="assets" className="mt-4 space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {[
              { key: "music", label: "Upload Music", accept: "audio/*" },
              { key: "character", label: "Character Images", accept: "image/*" },
              { key: "logo", label: "Logo", accept: "image/*" },
              { key: "background", label: "Background Images", accept: "image/*" },
            ].map((item) => (
              <Card key={item.key}>
                <CardHeader>
                  <CardTitle className="text-base">{item.label}</CardTitle>
                </CardHeader>
                <CardContent>
                  <Input
                    type="file"
                    accept={item.accept}
                    disabled={busy === `upload-${item.key}`}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) upload(item.key, file);
                    }}
                  />
                </CardContent>
              </Card>
            ))}
          </div>
          <Card>
            <CardHeader>
              <CardTitle>Uploaded assets</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {project.assets.map((a) => (
                <div key={a.id} className="flex items-center justify-between text-sm">
                  <span className="text-slate-300">
                    {a.type}: {a.name}
                  </span>
                  <a className="text-cyan-300" href={a.url} target="_blank" rel="noreferrer">
                    View
                  </a>
                </div>
              ))}
              {!project.assets.length ? (
                <p className="text-sm text-slate-500">No assets yet</p>
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="story" className="mt-4 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Prompt & lyrics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Prompt</Label>
                <Textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Lyrics</Label>
                <Textarea value={lyrics} onChange={(e) => setLyrics(e.target.value)} rows={8} />
              </div>
              <Button onClick={saveMeta} disabled={busy === "save"}>
                Save
              </Button>
            </CardContent>
          </Card>
          {project.story ? (
            <Card>
              <CardHeader>
                <CardTitle>Generated story</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-300">
                  {project.story}
                </p>
              </CardContent>
            </Card>
          ) : null}
        </TabsContent>

        <TabsContent value="pipeline" className="mt-4 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Generation pipeline</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Button onClick={() => run("analyze")} disabled={!!busy}>
                {busy === "analyze" ? "Analyzing..." : "1. Analyze music"}
              </Button>
              <Button variant="secondary" onClick={() => run("story")} disabled={!!busy}>
                {busy === "story" ? "Storyboarding..." : "2. Generate story"}
              </Button>
              <Button variant="secondary" onClick={() => run("generate")} disabled={!!busy}>
                {busy === "generate" ? "Generating..." : "3. Generate video"}
              </Button>
              <Button variant="outline" onClick={() => run("merge")} disabled={!!busy}>
                {busy === "merge" ? "Merging..." : "4. Merge clips"}
              </Button>
            </CardContent>
          </Card>
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Music analysis</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-slate-300">
                {project.musicAnalysis ? (
                  <>
                    <div>BPM: {project.musicAnalysis.bpm}</div>
                    <div>Duration: {project.musicAnalysis.duration?.toFixed?.(1)}s</div>
                    <div>Chapters: {project.chapters.length}</div>
                    <div className="max-h-48 space-y-1 overflow-auto">
                      {project.chapters.map((c) => (
                        <div key={c.id} className="rounded-lg bg-white/5 px-3 py-2">
                          {c.title} · {c.type} · {c.startTime.toFixed(1)}–{c.endTime.toFixed(1)}s
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="text-slate-500">Run music analysis to detect transitions.</p>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Scenes</CardTitle>
              </CardHeader>
              <CardContent className="max-h-72 space-y-2 overflow-auto">
                {project.scenes.map((s) => (
                  <div key={s.id} className="rounded-lg bg-white/5 px-3 py-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-white">{s.title}</span>
                      <Badge>{s.status}</Badge>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {s.duration.toFixed(1)}s · {s.emotion || "—"}
                    </div>
                  </div>
                ))}
                {!project.scenes.length ? (
                  <p className="text-sm text-slate-500">Generate story to create scenes.</p>
                ) : null}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="output" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Final video</CardTitle>
            </CardHeader>
            <CardContent>
              {project.finalVideoUrl ? (
                <video
                  className="aspect-video w-full rounded-2xl bg-black"
                  src={project.finalVideoUrl}
                  controls
                />
              ) : (
                <p className="text-sm text-slate-500">Final render will appear here after merge.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
