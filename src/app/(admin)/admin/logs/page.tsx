"use client";
import { useEffect, useState } from "react";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent } from "@/components/ui/card";
export default function AdminLogsPage() {
  const [logs, setLogs] = useState<Array<{id:string;level:string;category:string;message:string}>>([]);
  useEffect(()=>{ fetch("/api/admin/logs").then(r=>r.json()).then(d=>setLogs(d.logs||[])); },[]);
  return (
    <div>
      <Topbar title="Admin Logs" />
      <div className="space-y-2">
        {logs.map((l)=>(
          <Card key={l.id}><CardContent className="p-4 text-sm text-slate-300">[{l.level}] {l.category}: {l.message}</CardContent></Card>
        ))}
      </div>
    </div>
  );
}
