"use client";
import { useEffect, useState } from "react";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
export default function AdminJobsPage() {
  const [jobs, setJobs] = useState<Array<{id:string;type:string;status:string;user?:{email?:string}}>>([]);
  useEffect(()=>{ fetch("/api/admin/jobs").then(r=>r.json()).then(d=>setJobs(d.jobs||[])); },[]);
  return (
    <div>
      <Topbar title="Admin Jobs" />
      <div className="space-y-2">
        {jobs.map((j)=>(
          <Card key={j.id}><CardContent className="flex items-center justify-between p-4 text-sm">
            <div><div className="text-white">{j.type}</div><div className="text-xs text-slate-500">{j.user?.email}</div></div>
            <Badge>{j.status}</Badge>
          </CardContent></Card>
        ))}
      </div>
    </div>
  );
}
