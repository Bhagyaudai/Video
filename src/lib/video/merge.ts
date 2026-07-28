import { execFile } from "child_process";
import { promisify } from "util";
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "fs";
import { join } from "path";
import { downloadToFile, uploadFile } from "@/lib/s3";
import { nanoid } from "nanoid";

const execFileAsync = promisify(execFile);

export type MergeClip = {
  url: string;
  key?: string;
  duration: number;
  trimStart?: number;
  trimEnd?: number | null;
  transition?: "NONE" | "FADE" | "CROSS_DISSOLVE" | "CUT";
};

export type MergeOptions = {
  clips: MergeClip[];
  audioPath?: string;
  fps?: number;
  width?: number;
  height?: number;
  outputName?: string;
  fadeIn?: boolean;
  fadeOut?: boolean;
  crossDissolveSeconds?: number;
  motionBlur?: boolean;
};

function parseUrlToKey(url: string): string | null {
  if (url.startsWith("/api/storage/")) {
    return decodeURIComponent(url.replace("/api/storage/", ""));
  }
  return null;
}

async function materializeClip(clip: MergeClip, dest: string) {
  const key = clip.key || parseUrlToKey(clip.url);
  if (key) {
    await downloadToFile(key, dest);
    return;
  }
  if (clip.url.startsWith("http")) {
    const res = await fetch(clip.url);
    if (!res.ok) throw new Error(`Failed to download clip: ${clip.url}`);
    const buf = Buffer.from(await res.arrayBuffer());
    writeFileSync(dest, buf);
    return;
  }
  if (existsSync(clip.url)) {
    writeFileSync(dest, readFileSync(clip.url));
    return;
  }
  throw new Error(`Unable to resolve clip: ${clip.url}`);
}

export async function mergeVideoClips(options: MergeOptions): Promise<{
  url: string;
  key: string;
  path: string;
}> {
  const {
    clips,
    audioPath,
    fps = 24,
    width = 1920,
    height = 1080,
    fadeIn = true,
    fadeOut = true,
    crossDissolveSeconds = 0.6,
    motionBlur = true,
  } = options;

  if (!clips.length) throw new Error("No clips to merge");

  const workDir = join(process.cwd(), ".tmp", "merge", nanoid(8));
  mkdirSync(workDir, { recursive: true });

  const normalized: string[] = [];
  for (let i = 0; i < clips.length; i++) {
    const rawPath = join(workDir, `raw-${i}.mp4`);
    const normPath = join(workDir, `norm-${i}.mp4`);
    await materializeClip(clips[i], rawPath);

    const trimStart = clips[i].trimStart || 0;
    const trimEnd = clips[i].trimEnd;
    const trimArgs =
      trimEnd != null
        ? ["-ss", String(trimStart), "-to", String(trimEnd)]
        : trimStart > 0
          ? ["-ss", String(trimStart)]
          : [];

    const blurFilter = motionBlur
      ? `,tmix=frames=2:weights='1 1'`
      : "";

    await execFileAsync(
      "ffmpeg",
      [
        "-y",
        ...trimArgs,
        "-i",
        rawPath,
        "-vf",
        `scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,fps=${fps}${blurFilter},format=yuv420p`,
        "-an",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "18",
        "-movflags",
        "+faststart",
        normPath,
      ],
      { timeout: 300000 }
    );
    normalized.push(normPath);
  }

  const outputPath = join(workDir, options.outputName || "final.mp4");

  if (normalized.length === 1) {
    const fadeFilters: string[] = [];
    if (fadeIn) fadeFilters.push("fade=t=in:st=0:d=0.5");
    if (fadeOut) {
      const dur = clips[0].duration;
      fadeFilters.push(`fade=t=out:st=${Math.max(0, dur - 0.8)}:d=0.8`);
    }
    const vf = fadeFilters.length ? fadeFilters.join(",") : "null";
    const args = ["-y", "-i", normalized[0]];
    if (audioPath) args.push("-i", audioPath);
    args.push("-vf", vf, "-c:v", "libx264", "-pix_fmt", "yuv420p");
    if (audioPath) {
      args.push("-c:a", "aac", "-shortest", "-map", "0:v:0", "-map", "1:a:0?");
    } else {
      args.push("-an");
    }
    args.push(outputPath);
    await execFileAsync("ffmpeg", args, { timeout: 300000 });
  } else {
    // xfade chain for cross dissolves / fades
    const inputArgs: string[] = [];
    normalized.forEach((p) => inputArgs.push("-i", p));
    if (audioPath) inputArgs.push("-i", audioPath);

    let filter = "";
    let lastLabel = "[0:v]";
    let offset = 0;
    for (let i = 1; i < normalized.length; i++) {
      const transition = clips[i].transition || "CROSS_DISSOLVE";
      const type =
        transition === "FADE"
          ? "fade"
          : transition === "CUT" || transition === "NONE"
            ? "fade"
            : "dissolve";
      const dur =
        transition === "CUT" || transition === "NONE" ? 0.01 : crossDissolveSeconds;
      offset += Math.max(0.1, clips[i - 1].duration - dur);
      const outLabel = i === normalized.length - 1 ? "[vout]" : `[v${i}]`;
      filter += `${lastLabel}[${i}:v]xfade=transition=${type}:duration=${dur}:offset=${offset.toFixed(3)}${outLabel};`;
      lastLabel = outLabel;
    }

    if (fadeIn || fadeOut) {
      const fades: string[] = [];
      if (fadeIn) fades.push("fade=t=in:st=0:d=0.5");
      if (fadeOut) {
        const total = clips.reduce((s, c) => s + c.duration, 0);
        fades.push(`fade=t=out:st=${Math.max(0, total - 1)}:d=1`);
      }
      filter += `[vout]${fades.join(",")}[vfinal];`;
    } else {
      filter += "[vout]null[vfinal];";
    }

    const args = ["-y", ...inputArgs, "-filter_complex", filter, "-map", "[vfinal]"];
    if (audioPath) {
      args.push("-map", `${normalized.length}:a:0?`, "-c:a", "aac", "-shortest");
    }
    args.push(
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-r",
      String(fps),
      "-movflags",
      "+faststart",
      outputPath
    );

    try {
      await execFileAsync("ffmpeg", args, { timeout: 600000 });
    } catch {
      // Fallback: concat demuxer
      const listPath = join(workDir, "list.txt");
      writeFileSync(
        listPath,
        normalized.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join("\n")
      );
      const fallback = ["-y", "-f", "concat", "-safe", "0", "-i", listPath];
      if (audioPath) fallback.push("-i", audioPath);
      fallback.push("-c:v", "libx264", "-pix_fmt", "yuv420p");
      if (audioPath) fallback.push("-c:a", "aac", "-shortest", "-map", "0:v:0", "-map", "1:a:0?");
      fallback.push(outputPath);
      await execFileAsync("ffmpeg", fallback, { timeout: 600000 });
    }
  }

  const uploaded = await uploadFile(outputPath, {
    filename: options.outputName || "final.mp4",
    mimeType: "video/mp4",
    folder: "generated/final",
  });

  return { url: uploaded.url, key: uploaded.key, path: outputPath };
}
