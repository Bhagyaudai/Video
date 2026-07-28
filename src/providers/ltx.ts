import { createHttpProvider } from "./http-provider";
import { GenerateImageInput, GenerateVideoInput } from "./base";

export const LtxProvider = createHttpProvider({
  name: "LTX",
  envKey: "LTX_API_KEY",
  baseUrl: "https://api.ltx.video/v1",
  videoPath: "/generation",
  imagePath: "/image",
  statusPath: (id) => `/generation/${id}`,
  cancelPath: (id) => `/generation/${id}/cancel`,
  mapVideoBody: (input: GenerateVideoInput) => ({
    prompt: input.prompt,
    negative_prompt: input.negativePrompt,
    duration: input.durationSeconds,
    aspect_ratio: input.aspectRatio || "16:9",
    fps: input.fps || 24,
  }),
  mapImageBody: (input: GenerateImageInput) => ({
    prompt: input.prompt,
    negative_prompt: input.negativePrompt,
    aspect_ratio: input.aspectRatio || "16:9",
  }),
});
