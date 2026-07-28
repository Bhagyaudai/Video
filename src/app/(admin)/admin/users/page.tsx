"use client";
import { useEffect, useState } from "react";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<Array<{id:string;name:string;email:string;credits:number;role:string}>>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    fetch("/api/admin/users").then(async (r) => {
      const d = await r.json();
      if (!r.ok) setError(d.error || "Forbidden");
      else setUsers(d.users || []);
    });
  }, []);
  return (
    <div>
      <Topbar title="Admin Users" />
      {error ? <Card><CardContent className="p-6 text-rose-300">{error}</CardContent></Card> : null}
      <div className="space-y-3">
        {users.map((u) => (
          <Card key={u.id}>
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <div className="font-medium text-white">{u.name}</div>
                <div className="text-xs text-slate-500">{u.email}</div>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <span>{u.credits} credits</span>
                <Badge>{u.role}</Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
