"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/auth-client";

type Pack = {
  id: string;
  name: string;
  credits: number;
  amount: number;
  description: string;
};

export default function SettingsPage() {
  const { data } = useSession();
  const [packs, setPacks] = useState<Pack[]>([]);
  const [stripeConfigured, setStripeConfigured] = useState(false);

  useEffect(() => {
    fetch("/api/payments")
      .then((r) => r.json())
      .then((d) => {
        setPacks(d.packs || []);
        setStripeConfigured(Boolean(d.stripeConfigured));
      });
  }, []);

  async function buy(packId: string) {
    const res = await fetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ packId }),
    });
    const data = await res.json();
    if (!res.ok) return toast.error(data.error || "Checkout failed");
    if (data.url) {
      window.location.href = data.url;
      return;
    }
    toast.success(data.message || `Credits updated: ${data.credits}`);
  }

  return (
    <div>
      <Topbar title="Settings" subtitle="Account, credits, and billing" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Account</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-slate-300">
            <div>Name: {data?.user?.name}</div>
            <div>Email: {data?.user?.email}</div>
            <div>
              Credits: {(data?.user as { credits?: number } | undefined)?.credits ?? "—"}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Buy credits {stripeConfigured ? "" : "(demo mode)"}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {packs.map((pack) => (
              <div
                key={pack.id}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3"
              >
                <div>
                  <div className="font-medium text-white">{pack.name}</div>
                  <div className="text-xs text-slate-400">
                    {pack.credits} credits · ${(pack.amount / 100).toFixed(2)}
                  </div>
                </div>
                <Button size="sm" onClick={() => buy(pack.id)}>
                  Purchase
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
