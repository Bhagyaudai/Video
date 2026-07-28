"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type Scene = {
  id: string;
  title: string;
  emotion?: string | null;
  prompt: string;
  cameraPrompt?: string | null;
  lightingPrompt?: string | null;
  actionPrompt?: string | null;
  backgroundPrompt?: string | null;
  transitionPrompt?: string | null;
  startTime: number;
  endTime: number;
  status: string;
};

export default function StoryboardPage() {
  const params = useParams<{ id: string }>();
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [story, setStory] = useState("");

  useEffect(() => {
    fetch(`/api/projects/${params.id}`)
      .then((r) => r.json())
      .then((d) => {
        setScenes(d.project?.scenes || []);
        setStory(d.project?.story || "");
      });
  }, [params.id]);

  return (
    <div>
      <Topbar title="Storyboard" subtitle="Scene list, camera, lighting, and emotion map" />
      {story ? (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Story</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-300">{story}</p>
          </CardContent>
        </Card>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2">
        {scenes.map((scene, i) => (
          <Card key={scene.id}>
            <CardHeader>
              <div className="flex items-center justify-between gap-3">
                <CardTitle className="text-base">
                  {i + 1}. {scene.title}
                </CardTitle>
                <Badge>{scene.status}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-slate-300">
              <div>
                <span className="text-slate-500">Emotion:</span> {scene.emotion || "—"}
              </div>
              <div>
                <span className="text-slate-500">Time:</span> {scene.startTime.toFixed(1)}s –{" "}
                {scene.endTime.toFixed(1)}s
              </div>
              <div>
                <span className="text-slate-500">Camera:</span> {scene.cameraPrompt}
              </div>
              <div>
                <span className="text-slate-500">Lighting:</span> {scene.lightingPrompt}
              </div>
              <div>
                <span className="text-slate-500">Action:</span> {scene.actionPrompt}
              </div>
              <div>
                <span className="text-slate-500">Background:</span> {scene.backgroundPrompt}
              </div>
              <div>
                <span className="text-slate-500">Transition:</span> {scene.transitionPrompt}
              </div>
              <p className="rounded-xl bg-white/5 p-3 text-xs leading-relaxed text-slate-400">
                {scene.prompt}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
