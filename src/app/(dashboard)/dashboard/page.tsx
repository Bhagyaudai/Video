"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Plus, Film } from "lucide-react";
import { motion } from "framer-motion";

type Project = {
  id: string;
  title: string;
  status: string;
  progress: number;
  updatedAt: string;
  _count?: { scenes: number };
};

export default function DashboardPage() {
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    fetch("/api/projects")
      .then((r) => r.json())
      .then((d) => setProjects(d.projects || []))
      .catch(() => setProjects([]));
  }, []);

  const completed = projects.filter((p) => p.status === "COMPLETED").length;
  const active = projects.filter((p) =>
    ["ANALYZING", "STORYBOARDING", "GENERATING", "MERGING"].includes(p.status)
  ).length;

  return (
    <div>
      <Topbar title="Dashboard" subtitle="Your cinematic production overview" />
      <div className="mb-8 grid gap-4 md:grid-cols-3">
        {[
          { label: "Projects", value: projects.length },
          { label: "Active jobs", value: active },
          { label: "Completed", value: completed },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium text-slate-400">{stat.label}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-semibold text-white">{stat.value}</div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-medium text-white">Recent projects</h2>
        <Link href="/projects/new">
          <Button>
            <Plus className="h-4 w-4" /> New project
          </Button>
        </Link>
      </div>

      <div className="grid gap-4">
        {projects.slice(0, 8).map((project) => (
          <Link key={project.id} href={`/projects/${project.id}`}>
            <Card className="transition hover:border-cyan-400/30">
              <CardContent className="flex items-center justify-between gap-4 p-5">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-300">
                    <Film className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="font-medium text-white">{project.title}</div>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                      <Badge>{project.status}</Badge>
                      <span>{project._count?.scenes || 0} scenes</span>
                    </div>
                  </div>
                </div>
                <div className="w-40">
                  <Progress value={project.progress || 0} />
                  <div className="mt-1 text-right text-xs text-slate-500">{project.progress || 0}%</div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
        {!projects.length ? (
          <Card>
            <CardContent className="p-8 text-center text-slate-400">
              No projects yet. Create your first music video.
            </CardContent>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
