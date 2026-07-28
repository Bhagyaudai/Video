"use client";

import { useEffect, useState } from "react";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { formatBytes } from "@/lib/utils";

type Asset = {
  id: string;
  name: string;
  type: string;
  url: string;
  size: number;
  mimeType: string;
  createdAt: string;
};

export default function AssetsPage() {
  const [assets, setAssets] = useState<Asset[]>([]);

  async function load() {
    const res = await fetch("/api/assets");
    const data = await res.json();
    setAssets(data.assets || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function remove(id: string) {
    const res = await fetch(`/api/assets/${id}`, { method: "DELETE" });
    if (!res.ok) return toast.error("Delete failed");
    toast.success("Deleted");
    load();
  }

  return (
    <div>
      <Topbar title="Asset Library" subtitle="Music, characters, logos, backgrounds, renders" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {assets.map((asset) => (
          <Card key={asset.id}>
            <CardContent className="space-y-3 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="font-medium text-white">{asset.name}</div>
                <Badge>{asset.type}</Badge>
              </div>
              <div className="text-xs text-slate-500">
                {formatBytes(asset.size)} · {asset.mimeType}
              </div>
              <div className="flex gap-2">
                <a href={asset.url} target="_blank" rel="noreferrer">
                  <Button size="sm" variant="secondary">
                    Open
                  </Button>
                </a>
                <Button size="sm" variant="destructive" onClick={() => remove(asset.id)}>
                  Delete
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
