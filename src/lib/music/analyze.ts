import { execFile } from "child_process";
import { promisify } from "util";
import { readFileSync, writeFileSync, mkdirSync, unlinkSync, existsSync } from "fs";
import { join } from "path";
import { parseBuffer } from "music-metadata";

const execFileAsync = promisify(execFile);

export type MusicSegmentType =
  | "intro"
  | "verse"
  | "prechorus"
  | "chorus"
  | "bridge"
  | "outro"
  | "silence"
  | "transition";

export interface BeatMarker {
  time: number;
  strength: number;
}

export interface MusicSegment {
  type: MusicSegmentType;
  start: number;
  end: number;
  energy: number;
  label: string;
}

export interface MusicAnalysisResult {
  duration: number;
  bpm: number;
  beats: BeatMarker[];
  segments: MusicSegment[];
  chapters: Array<{
    title: string;
    type: MusicSegmentType;
    startTime: number;
    endTime: number;
    energy: number;
    order: number;
    description: string;
  }>;
  silenceRegions: Array<{ start: number; end: number }>;
  sampleRate: number;
}

function mean(arr: number[]) {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function std(arr: number[]) {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  return Math.sqrt(mean(arr.map((x) => (x - m) ** 2)));
}

function movingAverage(arr: number[], window: number) {
  const out: number[] = [];
  for (let i = 0; i < arr.length; i++) {
    const start = Math.max(0, i - Math.floor(window / 2));
    const end = Math.min(arr.length, i + Math.ceil(window / 2));
    out.push(mean(arr.slice(start, end)));
  }
  return out;
}

async function extractMonoPcm(filePath: string, sampleRate = 22050): Promise<Float32Array> {
  const tmpDir = join(process.cwd(), ".tmp", "audio");
  mkdirSync(tmpDir, { recursive: true });
  const rawPath = join(tmpDir, `pcm-${Date.now()}.raw`);

  await execFileAsync(
    "ffmpeg",
    [
      "-y",
      "-i",
      filePath,
      "-ac",
      "1",
      "-ar",
      String(sampleRate),
      "-f",
      "f32le",
      rawPath,
    ],
    { timeout: 180000 }
  );

  const buf = readFileSync(rawPath);
  const samples = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
  try {
    unlinkSync(rawPath);
  } catch {
    // ignore
  }
  return samples;
}

function computeEnergyEnvelope(samples: Float32Array, sampleRate: number, hopMs = 50) {
  const hop = Math.floor((sampleRate * hopMs) / 1000);
  const energies: number[] = [];
  for (let i = 0; i < samples.length; i += hop) {
    const slice = samples.subarray(i, Math.min(samples.length, i + hop));
    let sum = 0;
    for (let j = 0; j < slice.length; j++) sum += slice[j] * slice[j];
    energies.push(Math.sqrt(sum / Math.max(1, slice.length)));
  }
  return { energies, hopMs, hop };
}

function detectSilence(
  energies: number[],
  hopMs: number,
  thresholdRatio = 0.08
): Array<{ start: number; end: number }> {
  const threshold = mean(energies) * thresholdRatio;
  const regions: Array<{ start: number; end: number }> = [];
  let start: number | null = null;
  for (let i = 0; i < energies.length; i++) {
    const silent = energies[i] < threshold;
    if (silent && start === null) start = i;
    if ((!silent || i === energies.length - 1) && start !== null) {
      const end = silent && i === energies.length - 1 ? i + 1 : i;
      const s = (start * hopMs) / 1000;
      const e = (end * hopMs) / 1000;
      if (e - s >= 0.35) regions.push({ start: s, end: e });
      start = null;
    }
  }
  return regions;
}

function detectBeats(
  energies: number[],
  hopMs: number
): { bpm: number; beats: BeatMarker[] } {
  const smoothed = movingAverage(energies, 3);
  const flux: number[] = [0];
  for (let i = 1; i < smoothed.length; i++) {
    flux.push(Math.max(0, smoothed[i] - smoothed[i - 1]));
  }
  const fluxMean = mean(flux);
  const fluxStd = std(flux);
  const threshold = fluxMean + fluxStd * 0.85;

  const beats: BeatMarker[] = [];
  let lastBeat = -Infinity;
  const minInterval = 0.22; // seconds
  for (let i = 1; i < flux.length - 1; i++) {
    const t = (i * hopMs) / 1000;
    if (flux[i] > threshold && flux[i] >= flux[i - 1] && flux[i] >= flux[i + 1]) {
      if (t - lastBeat >= minInterval) {
        beats.push({ time: t, strength: flux[i] });
        lastBeat = t;
      }
    }
  }

  // Estimate BPM from inter-beat intervals
  const intervals: number[] = [];
  for (let i = 1; i < beats.length; i++) {
    const d = beats[i].time - beats[i - 1].time;
    if (d > 0.25 && d < 1.2) intervals.push(d);
  }
  let bpm = 120;
  if (intervals.length) {
    const avg = mean(intervals);
    bpm = Math.round(60 / avg);
    // Fold into musical range
    while (bpm < 70) bpm *= 2;
    while (bpm > 180) bpm = Math.round(bpm / 2);
  }
  return { bpm, beats };
}

function detectTransitions(energies: number[], hopMs: number): number[] {
  const smoothed = movingAverage(energies, 8);
  const long = movingAverage(energies, 40);
  const transitions: number[] = [0];
  const duration = (energies.length * hopMs) / 1000;
  let last = 0;
  for (let i = 20; i < smoothed.length - 20; i++) {
    const delta = Math.abs(smoothed[i] - long[i]);
    const localStd = std(smoothed.slice(i - 20, i + 20));
    const t = (i * hopMs) / 1000;
    if (delta > localStd * 1.4 && t - last > 4.5) {
      transitions.push(t);
      last = t;
    }
  }
  if (duration - transitions[transitions.length - 1] > 2) {
    transitions.push(duration);
  } else {
    transitions[transitions.length - 1] = duration;
  }
  return transitions;
}

function classifySegment(
  index: number,
  total: number,
  energy: number,
  globalMean: number,
  silence: boolean
): MusicSegmentType {
  if (silence) return "silence";
  if (index === 0) return "intro";
  if (index === total - 1) return "outro";
  const ratio = energy / Math.max(globalMean, 1e-6);
  if (ratio > 1.25) return "chorus";
  if (ratio > 1.05) return index % 3 === 0 ? "prechorus" : "verse";
  if (ratio < 0.75) return "bridge";
  return "verse";
}

export async function analyzeMusicFile(filePath: string): Promise<MusicAnalysisResult> {
  if (!existsSync(filePath)) {
    throw new Error(`Music file not found: ${filePath}`);
  }

  const fileBuf = readFileSync(filePath);
  const meta = await parseBuffer(fileBuf);
  const duration = meta.format.duration || 0;
  const sampleRate = 22050;
  const samples = await extractMonoPcm(filePath, sampleRate);
  const { energies, hopMs } = computeEnergyEnvelope(samples, sampleRate);
  const silenceRegions = detectSilence(energies, hopMs);
  const { bpm, beats } = detectBeats(energies, hopMs);
  const boundaries = detectTransitions(energies, hopMs);
  const globalMean = mean(energies);

  const segments: MusicSegment[] = [];
  for (let i = 0; i < boundaries.length - 1; i++) {
    const start = boundaries[i];
    const end = boundaries[i + 1];
    if (end - start < 2.5 && i < boundaries.length - 2) {
      // merge tiny fragments into next boundary later
    }
    const startIdx = Math.floor((start * 1000) / hopMs);
    const endIdx = Math.floor((end * 1000) / hopMs);
    const slice = energies.slice(startIdx, Math.max(startIdx + 1, endIdx));
    const energy = mean(slice);
    const isSilent = silenceRegions.some(
      (r) => start >= r.start - 0.2 && end <= r.end + 0.2
    );
    const type = classifySegment(i, boundaries.length - 1, energy, globalMean, isSilent);
    segments.push({
      type,
      start,
      end,
      energy,
      label: `${type} ${segments.filter((s) => s.type === type).length + 1}`,
    });
  }

  // Merge tiny segments (< 3s) with neighbors based on music transitions, never fixed 10s
  const merged: MusicSegment[] = [];
  for (const seg of segments) {
    if (merged.length && seg.end - seg.start < 3) {
      const prev = merged[merged.length - 1];
      prev.end = seg.end;
      prev.energy = (prev.energy + seg.energy) / 2;
      continue;
    }
    merged.push({ ...seg });
  }

  // Split overly long chapters at strong beats / energy changes (still music-driven)
  const finalSegments: MusicSegment[] = [];
  for (const seg of merged) {
    const len = seg.end - seg.start;
    if (len <= 18) {
      finalSegments.push(seg);
      continue;
    }
    const midBeats = beats
      .filter((b) => b.time > seg.start + 5 && b.time < seg.end - 5)
      .sort((a, b) => b.strength - a.strength);
    const cut = midBeats[0]?.time;
    if (cut) {
      finalSegments.push({ ...seg, end: cut, label: `${seg.type}-a` });
      finalSegments.push({
        ...seg,
        start: cut,
        label: `${seg.type}-b`,
      });
    } else {
      finalSegments.push(seg);
    }
  }

  const chapters = finalSegments.map((seg, order) => ({
    title: seg.label.replace(/\b\w/g, (c) => c.toUpperCase()),
    type: seg.type,
    startTime: Number(seg.start.toFixed(3)),
    endTime: Number(seg.end.toFixed(3)),
    energy: Number(seg.energy.toFixed(5)),
    order,
    description: `Cinematic ${seg.type} chapter from ${seg.start.toFixed(1)}s to ${seg.end.toFixed(1)}s`,
  }));

  const result: MusicAnalysisResult = {
    duration: Number((duration || samples.length / sampleRate).toFixed(3)),
    bpm,
    beats: beats.map((b) => ({
      time: Number(b.time.toFixed(3)),
      strength: Number(b.strength.toFixed(5)),
    })),
    segments: finalSegments,
    chapters,
    silenceRegions,
    sampleRate,
  };

  const cacheDir = join(process.cwd(), ".tmp", "analysis");
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(join(cacheDir, `last-analysis.json`), JSON.stringify(result, null, 2));
  return result;
}
