import { createHttpProvider } from "./http-provider";
import { GenerateImageInput, GenerateVideoInput } from "./base";

export const HailuoProvider = createHttpProvider({
  name: "HAILUO",
  envKey: "HAILUO_API_KEY",
  baseUrl: "https://api.minimax.chat/v1",
  videoPath: "/video_generation",
  imagePath: "/image_generation",
  statusPath: (id) => `/query/video_generation?task_id=${id}`,
  cancelPath: (id) => `/video_generation/${id}/cancel`,
  mapVideoBody: (input: GenerateVideoInput) => ({
    model: "T2V-01",
    prompt: input.prompt,
    duration: Math.min(6, Math.max(3, Math.round(input.durationSeconds))),
  }),
  mapImageBody: (input: GenerateImageInput) => ({
    model: "image-01",
    prompt: input.prompt,
    aspect_ratio: input.aspectRatio || "16:9",
  }),
  parseCreate: (data) => {
    const d = data as { task_id?: string; id?: string };
    return { jobId: String(d.task_id || d.id), status: "queued", progress: 0, raw: data };
  },
});
