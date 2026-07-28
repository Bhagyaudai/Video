import { createHttpProvider } from "./http-provider";
import { GenerateImageInput, GenerateVideoInput } from "./base";

export const PixVerseProvider = createHttpProvider({
  name: "PIXVERSE",
  envKey: "PIXVERSE_API_KEY",
  baseUrl: "https://app-api.pixverse.ai/openapi/v2",
  videoPath: "/video/text/generate",
  imagePath: "/image/generate",
  statusPath: (id) => `/video/result/${id}`,
  cancelPath: (id) => `/video/cancel/${id}`,
  authHeader: (apiKey) => ({ API_KEY: apiKey }),
  mapVideoBody: (input: GenerateVideoInput) => ({
    prompt: input.prompt,
    negative_prompt: input.negativePrompt,
    aspect_ratio: input.aspectRatio || "16:9",
    duration: Math.min(8, Math.max(5, Math.round(input.durationSeconds))),
    quality: "540p",
    model: "v3.5",
  }),
  mapImageBody: (input: GenerateImageInput) => ({
    prompt: input.prompt,
    negative_prompt: input.negativePrompt,
    aspect_ratio: input.aspectRatio || "16:9",
  }),
});
