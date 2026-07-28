import { sanitizePrompt, buildCharacterConsistencyBlock } from "@/lib/security/sanitize";
import type { MusicAnalysisResult } from "@/lib/music/analyze";

export interface StoryCharacter {
  name: string;
  faceDescription?: string | null;
  clothing?: string | null;
  hijab?: string | null;
  hairstyle?: string | null;
  accessories?: string | null;
  colors?: string | null;
  proportions?: string | null;
  description?: string | null;
}

export interface ScenePlan {
  order: number;
  title: string;
  chapterIndex: number;
  startTime: number;
  endTime: number;
  duration: number;
  emotion: string;
  prompt: string;
  negativePrompt: string;
  cameraPrompt: string;
  lightingPrompt: string;
  actionPrompt: string;
  backgroundPrompt: string;
  transitionPrompt: string;
  transition: "NONE" | "FADE" | "CROSS_DISSOLVE" | "CUT";
}

export interface StoryPlan {
  story: string;
  emotionMap: Array<{ time: number; emotion: string; intensity: number }>;
  cameraPlan: Array<{ scene: number; shot: string; movement: string }>;
  lightingPlan: Array<{ scene: number; lighting: string; mood: string }>;
  scenes: ScenePlan[];
}

const EMOTIONS = [
  "hopeful",
  "intimate",
  "powerful",
  "melancholic",
  "euphoric",
  "tense",
  "serene",
  "cinematic",
  "nostalgic",
  "triumphant",
];

const CAMERAS = [
  "slow push-in close-up",
  "orbiting medium shot",
  "wide establishing drone",
  "handheld tracking shot",
  "low-angle heroic shot",
  "over-the-shoulder intimate shot",
  "crane rise reveal",
  "side profile tracking",
];

const LIGHTING = [
  "golden hour rim light",
  "soft volumetric god rays",
  "neon cyan magenta practicals",
  "moody chiaroscuro",
  "cool blue moonlight",
  "warm tungsten interior",
  "stormy overcast diffusion",
  "spotlight theatrical beam",
];

function emotionForChapter(type: string, energy: number, index: number) {
  if (type === "chorus") return energy > 0.05 ? "euphoric" : "powerful";
  if (type === "bridge") return "melancholic";
  if (type === "intro") return "serene";
  if (type === "outro") return "nostalgic";
  if (type === "silence") return "intimate";
  return EMOTIONS[index % EMOTIONS.length];
}

function buildLocalStory(params: {
  title: string;
  prompt?: string | null;
  lyrics?: string | null;
  analysis: MusicAnalysisResult;
  characters: StoryCharacter[];
  style?: string;
  tone?: string;
}): StoryPlan {
  const { title, prompt, lyrics, analysis, characters, style, tone } = params;
  const characterBlocks = characters.map(buildCharacterConsistencyBlock);
  const lead = characters[0]?.name || "the protagonist";
  const styleText = style || "cinematic music video";
  const toneText = tone || "emotional and visually rich";

  const story = sanitizePrompt(
    [
      `${title} is a ${styleText} journey told through ${analysis.chapters.length} music-driven chapters.`,
      `Tone: ${toneText}.`,
      prompt ? `Creative direction: ${prompt}` : "",
      `The narrative follows ${lead} across shifting emotional landscapes synchronized to ${analysis.bpm} BPM.`,
      lyrics ? `Lyrical themes inform the imagery: ${lyrics.slice(0, 400)}` : "",
      "Each chapter begins and ends on detected musical transitions rather than fixed durations.",
      characterBlocks.length
        ? `Character consistency locks are enforced for: ${characters.map((c) => c.name).join(", ")}.`
        : "",
    ]
      .filter(Boolean)
      .join(" ")
  );

  const scenes: ScenePlan[] = analysis.chapters.map((chapter, index) => {
    const emotion = emotionForChapter(chapter.type, chapter.energy, index);
    const camera = CAMERAS[index % CAMERAS.length];
    const lighting = LIGHTING[index % LIGHTING.length];
    const duration = Math.max(0.1, chapter.endTime - chapter.startTime);
    const consistency = characterBlocks.join(" | ");
    const action =
      chapter.type === "chorus"
        ? `${lead} moves with heightened energy, expressive gestures, dynamic presence`
        : chapter.type === "bridge"
          ? `${lead} reflects quietly, subtle gestures, contemplative stillness`
          : `${lead} walks through the world of the song, natural cinematic performance`;

    const background =
      chapter.type === "chorus"
        ? "expansive cinematic cityscape at dusk, sweeping sky, dramatic clouds"
        : chapter.type === "verse"
          ? "intimate textured interiors and rain-kissed streets"
          : chapter.type === "bridge"
            ? "abstract dreamlike corridor of light and shadow"
            : "atmospheric landscape matching the musical mood";

    const negative =
      "blurry face, identity drift, different clothes, inconsistent hijab, deformed hands, extra limbs, watermark, logo spam, low resolution, jitter, text overlays";

    const scenePrompt = sanitizePrompt(
      [
        `Cinematic music video scene for "${title}"`,
        `chapter: ${chapter.title} (${chapter.type})`,
        `emotion: ${emotion}`,
        consistency,
        `action: ${action}`,
        `background: ${background}`,
        `camera: ${camera}`,
        `lighting: ${lighting}`,
        prompt || "",
        "photoreal cinematic grading, 35mm film look, shallow depth of field",
      ]
        .filter(Boolean)
        .join(". ")
    );

    return {
      order: index,
      title: chapter.title,
      chapterIndex: index,
      startTime: chapter.startTime,
      endTime: chapter.endTime,
      duration: Number(duration.toFixed(3)),
      emotion,
      prompt: scenePrompt,
      negativePrompt: negative,
      cameraPrompt: camera,
      lightingPrompt: lighting,
      actionPrompt: action,
      backgroundPrompt: background,
      transitionPrompt:
        index === 0
          ? "fade in from black"
          : chapter.type === "chorus"
            ? "energetic cross dissolve on beat"
            : "soft cross dissolve",
      transition:
        index === 0 ? "FADE" : chapter.type === "silence" ? "FADE" : "CROSS_DISSOLVE",
    };
  });

  return {
    story,
    emotionMap: scenes.map((s) => ({
      time: s.startTime,
      emotion: s.emotion,
      intensity: Number(
        (
          analysis.chapters[s.chapterIndex]?.energy /
            Math.max(...analysis.chapters.map((c) => c.energy), 1e-6)
        ).toFixed(3)
      ),
    })),
    cameraPlan: scenes.map((s) => ({
      scene: s.order,
      shot: s.cameraPrompt,
      movement: s.cameraPrompt,
    })),
    lightingPlan: scenes.map((s) => ({
      scene: s.order,
      lighting: s.lightingPrompt,
      mood: s.emotion,
    })),
    scenes,
  };
}

async function generateWithLLM(params: {
  title: string;
  prompt?: string | null;
  lyrics?: string | null;
  analysis: MusicAnalysisResult;
  characters: StoryCharacter[];
  style?: string;
  tone?: string;
}): Promise<StoryPlan | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const local = buildLocalStory(params);
  const body = {
    model: "gpt-4o-mini",
    temperature: 0.7,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You are a music-video director AI. Return JSON with keys story, scenes (array). Each scene must keep startTime/endTime from input chapters. Enforce character consistency.",
      },
      {
        role: "user",
        content: JSON.stringify({
          title: params.title,
          prompt: params.prompt,
          lyrics: params.lyrics?.slice(0, 3000),
          chapters: params.analysis.chapters,
          bpm: params.analysis.bpm,
          characters: params.characters,
          style: params.style,
          tone: params.tone,
          template: local,
        }),
      },
    ],
  };

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) return null;
    const parsed = JSON.parse(content) as Partial<StoryPlan>;
    if (!parsed.scenes?.length) return null;
    // Preserve timing from music analysis
    const scenes = local.scenes.map((base, i) => ({
      ...base,
      ...(parsed.scenes?.[i] || {}),
      startTime: base.startTime,
      endTime: base.endTime,
      duration: base.duration,
      order: base.order,
      chapterIndex: base.chapterIndex,
      prompt: sanitizePrompt(String(parsed.scenes?.[i]?.prompt || base.prompt)),
      negativePrompt: sanitizePrompt(
        String(parsed.scenes?.[i]?.negativePrompt || base.negativePrompt)
      ),
    }));
    return {
      story: sanitizePrompt(String(parsed.story || local.story)),
      emotionMap: parsed.emotionMap || local.emotionMap,
      cameraPlan: parsed.cameraPlan || local.cameraPlan,
      lightingPlan: parsed.lightingPlan || local.lightingPlan,
      scenes,
    };
  } catch {
    return null;
  }
}

export async function generateStoryPlan(params: {
  title: string;
  prompt?: string | null;
  lyrics?: string | null;
  analysis: MusicAnalysisResult;
  characters: StoryCharacter[];
  style?: string;
  tone?: string;
}): Promise<StoryPlan> {
  const llm = await generateWithLLM(params);
  return llm || buildLocalStory(params);
}
