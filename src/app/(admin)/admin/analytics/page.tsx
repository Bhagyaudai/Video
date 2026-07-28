"use client";
import { useEffect, useState } from "react";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
export default function AdminAnalyticsPage() {
  const [analytics, setAnalytics] = useState<Record<string, unknown> | null>(null);
  useEffect(()=>{ fetch("/api/admin/analytics").then(r=>r.json()).then(d=>setAnalytics(d.analytics)); },[]);
  return (
    <div>
      <Topbar title="Admin Analytics" />
      <Card>
        <CardHeader><CardTitle>Overview</CardTitle></CardHeader>
        <CardContent>
          <pre className="overflow-auto rounded-xl bg-black/30 p-4 text-xs text-slate-300">{JSON.stringify(analytics, null, 2)}</pre>
        </CardContent>
      </Card>
    </div>
  );
}
