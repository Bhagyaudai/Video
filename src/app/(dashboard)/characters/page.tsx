"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

const schema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  faceDescription: z.string().optional(),
  clothing: z.string().optional(),
  hijab: z.string().optional(),
  hairstyle: z.string().optional(),
  accessories: z.string().optional(),
  colors: z.string().optional(),
  proportions: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;
type Character = FormValues & { id: string; referenceUrls: string[] };

export default function CharactersPage() {
  const [characters, setCharacters] = useState<Character[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      description: "",
      faceDescription: "",
      clothing: "",
      hijab: "",
      hairstyle: "",
      accessories: "",
      colors: "",
      proportions: "",
    },
  });

  async function load() {
    const res = await fetch("/api/characters");
    const data = await res.json();
    setCharacters(data.characters || []);
  }

  useEffect(() => {
    load();
  }, []);

  const onSubmit = form.handleSubmit(async (values) => {
    let referenceUrls: string[] = [];
    if (file) {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("type", "character");
      const up = await fetch("/api/upload", { method: "POST", body: fd });
      const upData = await up.json();
      if (!up.ok) return toast.error(upData.error || "Upload failed");
      referenceUrls = [upData.asset.url];
    }
    const res = await fetch("/api/characters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...values, referenceUrls }),
    });
    const data = await res.json();
    if (!res.ok) return toast.error(data.error || "Failed");
    toast.success("Character saved with consistency lock");
    form.reset();
    setFile(null);
    load();
  });

  return (
    <div>
      <Topbar
        title="Character Library"
        subtitle="Lock face, clothes, hijab, hairstyle, accessories, colors, proportions"
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Add character</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-3" onSubmit={onSubmit}>
              <div className="space-y-2">
                <Label>Name</Label>
                <Input {...form.register("name")} />
              </div>
              <div className="space-y-2">
                <Label>Reference image</Label>
                <Input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} />
              </div>
              {(
                [
                  ["faceDescription", "Face"],
                  ["clothing", "Clothes"],
                  ["hijab", "Hijab"],
                  ["hairstyle", "Hairstyle"],
                  ["accessories", "Accessories"],
                  ["colors", "Colors"],
                  ["proportions", "Proportions"],
                ] as const
              ).map(([key, label]) => (
                <div className="space-y-2" key={key}>
                  <Label>{label}</Label>
                  <Input {...form.register(key)} />
                </div>
              ))}
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea {...form.register("description")} />
              </div>
              <Button type="submit">Save character</Button>
            </form>
          </CardContent>
        </Card>
        <div className="space-y-4">
          {characters.map((c) => (
            <Card key={c.id}>
              <CardContent className="flex gap-4 p-5">
                {c.referenceUrls?.[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={c.referenceUrls[0]}
                    alt={c.name}
                    className="h-24 w-24 rounded-2xl object-cover"
                  />
                ) : (
                  <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-white/5 text-slate-500">
                    No ref
                  </div>
                )}
                <div>
                  <div className="text-lg font-medium text-white">{c.name}</div>
                  <p className="mt-1 text-sm text-slate-400">{c.description}</p>
                  <p className="mt-2 text-xs text-slate-500">
                    {[c.clothing, c.hijab, c.hairstyle, c.colors].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
