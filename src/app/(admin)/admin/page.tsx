"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Analytics = {
  users: number;
  projects: number;
  jobs: number;
  completed: number;
  failed: number;
  creditVolume: number;
};

export default function AdminHomePage() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/analytics")
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Forbidden");
        setAnalytics(d.analytics);
      })
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div>
      <Topbar title="Admin" subtitle="Users, credits, jobs, providers, logs, analytics" />
      {error ? (
        <Card>
          <CardContent className="p-6 text-rose-300">{error}</CardContent>
        </Card>
      ) : (
        <>
          <div className="mb-6 grid gap-4 md:grid-cols-3">
            {[
              ["Users", analytics?.users],
              ["Projects", analytics?.projects],
              ["Jobs", analytics?.jobs],
              ["Completed", analytics?.completed],
              ["Failed jobs", analytics?.failed],
              ["Credit volume", analytics?.creditVolume],
            ].map(([label, value]) => (
              <Card key={String(label)}>
                <CardHeader>
                  <CardTitle className="text-sm text-slate-400">{label}</CardTitle>
                </CardHeader>
                <CardContent className="text-3xl font-semibold">{value ?? "—"}</CardContent>
              </Card>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            {[
              ["/admin/users", "Users"],
              ["/admin/credits", "Credits"],
              ["/admin/jobs", "Jobs"],
              ["/admin/providers", "Providers"],
              ["/admin/logs", "Logs"],
              ["/admin/analytics", "Analytics"],
            ].map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-cyan-200 hover:bg-white/10"
              >
                {label}
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
