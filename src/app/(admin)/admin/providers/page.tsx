"use client";
import { useEffect, useState } from "react";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
export default function AdminProvidersPage() {
  const [providers, setProviders] = useState<Array<{name:string;configured:boolean;enabled:boolean}>>([]);
  useEffect(()=>{ fetch("/api/admin/providers").then(r=>r.json()).then(d=>setProviders(d.providers||[])); },[]);
  return (
    <div>
      <Topbar title="Admin Providers" />
      <div className="grid gap-3 md:grid-cols-2">
        {providers.map((p)=>(
          <Card key={p.name}><CardContent className="flex items-center justify-between p-4">
            <div className="font-medium text-white">{p.name}</div>
            <div className="flex gap-2"><Badge>{p.configured ? "configured" : "fallback"}</Badge><Badge>{p.enabled ? "enabled" : "off"}</Badge></div>
          </CardContent></Card>
        ))}
      </div>
    </div>
  );
}
