import { describe, expect, it } from "vitest";
import { generateStoryPlan } from "@/lib/story/generate";
import type { MusicAnalysisResult } from "@/lib/music/analyze";

const analysis: MusicAnalysisResult = {
  duration: 40,
  bpm: 96,
  beats: [
    { time: 0.5, strength: 1 },
    { time: 1.1, strength: 0.8 },
  ],
  segments: [],
  silenceRegions: [],
  sampleRate: 22050,
  chapters: [
    {
      title: "Intro 1",
      type: "intro",
      startTime: 0,
      endTime: 8.4,
      energy: 0.02,
      order: 0,
      description: "intro",
    },
    {
      title: "Verse 1",
      type: "verse",
      startTime: 8.4,
      endTime: 22.1,
      energy: 0.04,
      order: 1,
      description: "verse",
    },
    {
      title: "Chorus 1",
      type: "chorus",
      startTime: 22.1,
      endTime: 40,
      energy: 0.08,
      order: 2,
      description: "chorus",
    },
  ],
};

describe("story generation", () => {
  it("creates scenes aligned to music chapters", async () => {
    const plan = await generateStoryPlan({
      title: "Emerald Night",
      prompt: "cinematic rain-soaked city",
      lyrics: "walking through neon reflections",
      analysis,
      characters: [
        {
          name: "Amina",
          clothing: "emerald coat",
          hijab: "charcoal silk",
          colors: "emerald charcoal",
        },
      ],
    });

    expect(plan.scenes).toHaveLength(3);
    expect(plan.scenes[0].startTime).toBe(0);
    expect(plan.scenes[2].endTime).toBe(40);
    expect(plan.scenes[0].prompt.toLowerCase()).toContain("amina");
    expect(plan.emotionMap.length).toBe(3);
    expect(plan.cameraPlan.length).toBe(3);
    expect(plan.lightingPlan.length).toBe(3);
  });
});
