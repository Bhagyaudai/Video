"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus } from "lucide-react";

type Project = {
  id: string;
  title: string;
  status: string;
  provider: string;
  updatedAt: string;
};

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  useEffect(() => {
    fetch("/api/projects")
      .then((r) => r.json())
      .then((d) => setProjects(d.projects || []));
  }, []);

  return (
    <div>
      <Topbar title="Projects" subtitle="All music video productions" />
      <div className="mb-6 flex justify-end">
        <Link href="/projects/new">
          <Button>
            <Plus className="h-4 w-4" /> Create project
          </Button>
        </Link>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {projects.map((p) => (
          <Link key={p.id} href={`/projects/${p.id}`}>
            <Card className="h-full transition hover:border-cyan-400/30">
              <CardContent className="space-y-3 p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-lg font-medium text-white">{p.title}</h3>
                  <Badge>{p.status}</Badge>
                </div>
                <p className="text-sm text-slate-400">Provider: {p.provider}</p>
                <p className="text-xs text-slate-500">
                  Updated {new Date(p.updatedAt).toLocaleString()}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
