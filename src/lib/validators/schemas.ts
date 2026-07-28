import { z } from "zod";

export const ProviderNameSchema = z.enum([
  "VEO",
  "RUNWAY",
  "KLING",
  "PIXVERSE",
  "HAILUO",
  "PIKA",
  "LTX",
  "WAN",
  "MOCK",
]);

export const CreateProjectSchema = z.object({
  title: z.string().min(1).max(120),
  description: z.string().max(2000).optional(),
  aspectRatio: z.enum(["16:9", "9:16", "1:1", "4:5"]).default("16:9"),
  resolution: z.enum(["1920x1080", "1280x720", "1080x1920", "1080x1080"]).default("1920x1080"),
  fps: z.union([z.literal(24), z.literal(25), z.literal(30)]).default(24),
  provider: ProviderNameSchema.default("MOCK"),
  prompt: z.string().max(4000).optional(),
  lyrics: z.string().max(20000).optional(),
  negativePrompt: z.string().max(2000).optional(),
});

export const UpdateProjectSchema = CreateProjectSchema.partial().extend({
  editorState: z.unknown().optional(),
  story: z.string().max(20000).optional(),
});

export const CreateCharacterSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(4000).optional(),
  referenceUrls: z.array(z.string().url()).max(10).default([]),
  faceDescription: z.string().max(2000).optional(),
  clothing: z.string().max(500).optional(),
  hijab: z.string().max(500).optional(),
  hairstyle: z.string().max(500).optional(),
  accessories: z.string().max(500).optional(),
  colors: z.string().max(500).optional(),
  proportions: z.string().max(500).optional(),
});

export const UpdateCharacterSchema = CreateCharacterSchema.partial();

export const SceneUpdateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  prompt: z.string().min(1).max(4000).optional(),
  negativePrompt: z.string().max(2000).optional().nullable(),
  cameraPrompt: z.string().max(2000).optional().nullable(),
  lightingPrompt: z.string().max(2000).optional().nullable(),
  actionPrompt: z.string().max(2000).optional().nullable(),
  backgroundPrompt: z.string().max(2000).optional().nullable(),
  transitionPrompt: z.string().max(2000).optional().nullable(),
  emotion: z.string().max(100).optional().nullable(),
  transition: z.enum(["NONE", "FADE", "CROSS_DISSOLVE", "CUT"]).optional(),
  trimStart: z.number().min(0).optional(),
  trimEnd: z.number().min(0).optional().nullable(),
  order: z.number().int().min(0).optional(),
  startTime: z.number().min(0).optional(),
  endTime: z.number().min(0).optional(),
});

export const GenerateStorySchema = z.object({
  projectId: z.string().cuid(),
  style: z.string().max(200).optional(),
  tone: z.string().max(200).optional(),
});

export const StartGenerationSchema = z.object({
  projectId: z.string().cuid(),
  sceneIds: z.array(z.string().cuid()).optional(),
  provider: ProviderNameSchema.optional(),
});

export const CheckoutSchema = z.object({
  packId: z.enum(["starter", "pro", "studio"]),
});

export const AttachCharacterSchema = z.object({
  characterId: z.string().cuid(),
  role: z.string().max(100).optional(),
});

export const EditorActionSchema = z.object({
  action: z.enum(["undo", "redo", "autosave", "snapshot"]),
  editorState: z.unknown().optional(),
  label: z.string().max(200).optional(),
});

export type CreateProjectInput = z.infer<typeof CreateProjectSchema>;
export type CreateCharacterInput = z.infer<typeof CreateCharacterSchema>;
