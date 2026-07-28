"use client";

import { useEffect, useState } from "react";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type Project = {
  id: string;
  title: string;
  finalVideoUrl?: string | null;
  status: string;
};

export default function DownloadsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  useEffect(() => {
    fetch("/api/projects")
      .then((r) => r.json())
      .then((d) => setProjects((d.projects || []).filter((p: Project) => p.finalVideoUrl)));
  }, []);

  return (
    <div>
      <Topbar title="Downloads" subtitle="Completed music video renders" />
      <div className="grid gap-4">
        {projects.map((p) => (
          <Card key={p.id}>
            <CardContent className="flex items-center justify-between gap-4 p-5">
              <div>
                <div className="font-medium text-white">{p.title}</div>
                <div className="text-xs text-slate-500">{p.status}</div>
              </div>
              <a href={p.finalVideoUrl!} download>
                <Button>Download</Button>
              </a>
            </CardContent>
          </Card>
        ))}
        {!projects.length ? (
          <Card>
            <CardContent className="p-8 text-center text-slate-400">
              No completed videos yet.
            </CardContent>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
