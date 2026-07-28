import { nanoid } from "nanoid";
import { execFile } from "child_process";
import { promisify } from "util";
import { mkdirSync, existsSync, writeFileSync, readFileSync } from "fs";
import { join } from "path";
import {
  AIProvider,
  GenerateImageInput,
  GenerateVideoInput,
  ProviderJobResult,
} from "./base";
import { uploadFile } from "@/lib/s3";

const execFileAsync = promisify(execFile);

type MockJob = {
  id: string;
  type: "video" | "image";
  status: ProviderJobResult["status"];
  progress: number;
  prompt: string;
  durationSeconds: number;
  aspectRatio: string;
  outputUrl?: string;
  createdAt: number;
  cancelled?: boolean;
};

const jobs = new Map<string, MockJob>();

function parseRes(aspectRatio: string): { w: number; h: number } {
  switch (aspectRatio) {
    case "9:16":
      return { w: 1080, h: 1920 };
    case "1:1":
      return { w: 1080, h: 1080 };
    case "4:5":
      return { w: 1080, h: 1350 };
    default:
      return { w: 1280, h: 720 };
  }
}

async function renderMockVideo(job: MockJob): Promise<string> {
  const tmpDir = join(process.cwd(), ".tmp", "mock-videos");
  mkdirSync(tmpDir, { recursive: true });
  const outPath = join(tmpDir, `${job.id}.mp4`);
  const { w, h } = parseRes(job.aspectRatio);
  const duration = Math.max(1, Math.min(job.durationSeconds, 30));
  const hue = Math.floor(Math.random() * 360);
  const safePrompt = job.prompt.replace(/[:\\']/g, " ").slice(0, 60);

  await execFileAsync(
    "ffmpeg",
    [
      "-y",
      "-f",
      "lavfi",
      "-i",
      `color=c=0x0B1220:s=${w}x${h}:d=${duration}:r=24`,
      "-f",
      "lavfi",
      "-i",
      `sine=frequency=${220 + (hue % 200)}:sample_rate=44100:duration=${duration}`,
      "-vf",
      `drawtext=text='AI Music Video Studio':fontsize=42:fontcolor=white:x=(w-text_w)/2:y=h*0.35,drawtext=text='${safePrompt}':fontsize=24:fontcolor=0x94A3B8:x=(w-text_w)/2:y=h*0.48,hue=h=${hue}`,
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-shortest",
      "-movflags",
      "+faststart",
      outPath,
    ],
    { timeout: 120000 }
  );

  const uploaded = await uploadFile(outPath, {
    filename: `${job.id}.mp4`,
    mimeType: "video/mp4",
    folder: "generated/videos",
  });
  return uploaded.url;
}

async function renderMockImage(job: MockJob): Promise<string> {
  const tmpDir = join(process.cwd(), ".tmp", "mock-images");
  mkdirSync(tmpDir, { recursive: true });
  const outPath = join(tmpDir, `${job.id}.png`);
  const { w, h } = parseRes(job.aspectRatio);
  const safePrompt = job.prompt.replace(/[:\\']/g, " ").slice(0, 40);

  await execFileAsync(
    "ffmpeg",
    [
      "-y",
      "-f",
      "lavfi",
      "-i",
      `color=c=0x111827:s=${w}x${h}:d=1`,
      "-frames:v",
      "1",
      "-vf",
      `drawtext=text='${safePrompt}':fontsize=36:fontcolor=white:x=(w-text_w)/2:y=(h-text_h)/2`,
      outPath,
    ],
    { timeout: 60000 }
  );

  const uploaded = await uploadFile(outPath, {
    filename: `${job.id}.png`,
    mimeType: "image/png",
    folder: "generated/images",
  });
  return uploaded.url;
}

async function processJob(job: MockJob) {
  try {
    job.status = "running";
    job.progress = 20;
    if (job.cancelled) {
      job.status = "cancelled";
      return;
    }
    await new Promise((r) => setTimeout(r, 400));
    job.progress = 60;
    const url =
      job.type === "video" ? await renderMockVideo(job) : await renderMockImage(job);
    if (job.cancelled) {
      job.status = "cancelled";
      return;
    }
    job.outputUrl = url;
    job.progress = 100;
    job.status = "succeeded";
  } catch (error) {
    job.status = "failed";
    job.progress = 100;
    console.error("[MOCK provider]", error);
  }
}

export class MockProvider implements AIProvider {
  readonly name = "MOCK" as const;

  async generateVideo(input: GenerateVideoInput): Promise<ProviderJobResult> {
    const id = `mock_vid_${nanoid(10)}`;
    const job: MockJob = {
      id,
      type: "video",
      status: "queued",
      progress: 0,
      prompt: input.prompt,
      durationSeconds: input.durationSeconds,
      aspectRatio: input.aspectRatio || "16:9",
      createdAt: Date.now(),
    };
    jobs.set(id, job);
    void processJob(job);
    return { jobId: id, status: "queued", progress: 0 };
  }

  async generateImage(input: GenerateImageInput): Promise<ProviderJobResult> {
    const id = `mock_img_${nanoid(10)}`;
    const job: MockJob = {
      id,
      type: "image",
      status: "queued",
      progress: 0,
      prompt: input.prompt,
      durationSeconds: 1,
      aspectRatio: input.aspectRatio || "16:9",
      createdAt: Date.now(),
    };
    jobs.set(id, job);
    void processJob(job);
    return { jobId: id, status: "queued", progress: 0 };
  }

  async getStatus(jobId: string): Promise<ProviderJobResult> {
    const job = jobs.get(jobId);
    if (!job) {
      // Persist a lightweight status file fallback for worker restarts
      const metaPath = join(process.cwd(), ".tmp", "mock-jobs", `${jobId}.json`);
      if (existsSync(metaPath)) {
        return JSON.parse(readFileSync(metaPath, "utf8"));
      }
      return { jobId, status: "failed", error: "Job not found" };
    }
    const result: ProviderJobResult = {
      jobId,
      status: job.status,
      progress: job.progress,
      outputUrl: job.outputUrl,
      error: job.status === "failed" ? "Mock generation failed" : undefined,
    };
    const metaDir = join(process.cwd(), ".tmp", "mock-jobs");
    mkdirSync(metaDir, { recursive: true });
    writeFileSync(join(metaDir, `${jobId}.json`), JSON.stringify(result));
    return result;
  }

  async cancelJob(jobId: string): Promise<ProviderJobResult> {
    const job = jobs.get(jobId);
    if (!job) return { jobId, status: "failed", error: "Job not found" };
    job.cancelled = true;
    job.status = "cancelled";
    return { jobId, status: "cancelled", progress: job.progress };
  }
}
