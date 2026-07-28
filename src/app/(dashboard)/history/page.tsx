"use client";

import { useEffect, useState } from "react";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type Project = {
  id: string;
  title: string;
  status: string;
  updatedAt: string;
  progress: number;
};

export default function HistoryPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  useEffect(() => {
    fetch("/api/projects")
      .then((r) => r.json())
      .then((d) => setProjects(d.projects || []));
  }, []);

  return (
    <div>
      <Topbar title="Project History" subtitle="Chronological production log" />
      <div className="space-y-3">
        {projects.map((p) => (
          <Card key={p.id}>
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <div className="font-medium text-white">{p.title}</div>
                <div className="text-xs text-slate-500">
                  {new Date(p.updatedAt).toLocaleString()}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-400">{p.progress}%</span>
                <Badge>{p.status}</Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
