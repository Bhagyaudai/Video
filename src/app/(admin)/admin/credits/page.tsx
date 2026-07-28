"use client";
import { useEffect, useState } from "react";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export default function AdminCreditsPage() {
  const [ledger, setLedger] = useState<Array<{id:string;amount:number;reason:string;user?:{email?:string}}>>([]);
  const [userId, setUserId] = useState("");
  const [amount, setAmount] = useState("100");
  const [reason, setReason] = useState("Admin grant");
  async function load() {
    const r = await fetch("/api/admin/credits");
    const d = await r.json();
    if (r.ok) setLedger(d.ledger || []);
  }
  useEffect(() => { load(); }, []);
  async function grant() {
    const res = await fetch("/api/admin/credits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, amount: Number(amount), reason }),
    });
    const data = await res.json();
    if (!res.ok) return toast.error(data.error || "Failed");
    toast.success("Credits updated");
    load();
  }
  return (
    <div>
      <Topbar title="Admin Credits" />
      <Card className="mb-6 max-w-xl">
        <CardHeader><CardTitle>Grant / deduct</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <Input placeholder="User ID" value={userId} onChange={(e)=>setUserId(e.target.value)} />
          <Input placeholder="Amount" value={amount} onChange={(e)=>setAmount(e.target.value)} />
          <Input placeholder="Reason" value={reason} onChange={(e)=>setReason(e.target.value)} />
          <Button onClick={grant}>Apply</Button>
        </CardContent>
      </Card>
      <div className="space-y-2">
        {ledger.map((l)=> (
          <Card key={l.id}><CardContent className="p-4 text-sm text-slate-300">{l.user?.email} · {l.amount} · {l.reason}</CardContent></Card>
        ))}
      </div>
    </div>
  );
}
