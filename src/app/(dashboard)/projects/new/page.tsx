"use client";

import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const schema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  prompt: z.string().optional(),
  lyrics: z.string().optional(),
  aspectRatio: z.enum(["16:9", "9:16", "1:1", "4:5"]),
  provider: z.enum(["MOCK", "VEO", "RUNWAY", "KLING", "PIXVERSE", "HAILUO", "PIKA", "LTX", "WAN"]),
});

type FormValues = z.infer<typeof schema>;

export default function NewProjectPage() {
  const router = useRouter();
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      description: "",
      prompt: "",
      lyrics: "",
      aspectRatio: "16:9",
      provider: "MOCK",
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Failed to create project");
      return;
    }
    toast.success("Project created");
    router.push(`/projects/${data.project.id}`);
  });

  return (
    <div>
      <Topbar title="Create Project" subtitle="Set the creative foundation" />
      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle>Project details</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={onSubmit}>
            <div className="space-y-2">
              <Label>Title</Label>
              <Input {...form.register("title")} placeholder="Midnight Drive" />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea {...form.register("description")} placeholder="Optional synopsis" />
            </div>
            <div className="space-y-2">
              <Label>Creative prompt</Label>
              <Textarea {...form.register("prompt")} placeholder="Visual style, world, mood..." />
            </div>
            <div className="space-y-2">
              <Label>Lyrics</Label>
              <Textarea {...form.register("lyrics")} placeholder="Paste lyrics to guide story AI" />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Aspect ratio</Label>
                <Select
                  value={form.watch("aspectRatio")}
                  onValueChange={(v) => form.setValue("aspectRatio", v as FormValues["aspectRatio"])}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["16:9", "9:16", "1:1", "4:5"].map((r) => (
                      <SelectItem key={r} value={r}>
                        {r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Provider</Label>
                <Select
                  value={form.watch("provider")}
                  onValueChange={(v) => form.setValue("provider", v as FormValues["provider"])}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["MOCK", "VEO", "RUNWAY", "KLING", "PIXVERSE", "HAILUO", "PIKA", "LTX", "WAN"].map(
                      (p) => (
                        <SelectItem key={p} value={p}>
                          {p}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Creating..." : "Create project"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
