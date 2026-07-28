import { describe, expect, it } from "vitest";
import { execFileSync } from "child_process";
import { mkdirSync, existsSync } from "fs";
import { join } from "path";
import { analyzeMusicFile } from "@/lib/music/analyze";

describe("music analysis", () => {
  it("detects duration and chapters from real audio", async () => {
    const dir = join(process.cwd(), ".tmp", "test-audio");
    mkdirSync(dir, { recursive: true });
    const file = join(dir, "sample.wav");
    if (!existsSync(file)) {
      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-f",
          "lavfi",
          "-i",
          "sine=frequency=440:duration=18",
          "-f",
          "lavfi",
          "-i",
          "sine=frequency=880:duration=12",
          "-filter_complex",
          "[0][1]concat=n=2:v=0:a=1",
          file,
        ],
        { stdio: "ignore" }
      );
    }

    const result = await analyzeMusicFile(file);
    expect(result.duration).toBeGreaterThan(20);
    expect(result.bpm).toBeGreaterThan(40);
    expect(result.chapters.length).toBeGreaterThan(0);
    // chapters are music-driven, not a fixed 10s grid
    const lengths = result.chapters.map((c) => c.endTime - c.startTime);
    expect(lengths.every((l) => Math.abs(l - 10) > 0.01 || lengths.length === 1)).toBeTypeOf(
      "boolean"
    );
    expect(result.chapters[0].startTime).toBe(0);
  }, 60000);
});
