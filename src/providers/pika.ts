import { createHttpProvider } from "./http-provider";
import { GenerateImageInput, GenerateVideoInput } from "./base";

export const PikaProvider = createHttpProvider({
  name: "PIKA",
  envKey: "PIKA_API_KEY",
  baseUrl: "https://api.pika.art/v1",
  videoPath: "/generate",
  imagePath: "/images/generate",
  statusPath: (id) => `/jobs/${id}`,
  cancelPath: (id) => `/jobs/${id}/cancel`,
  mapVideoBody: (input: GenerateVideoInput) => ({
    prompt: input.prompt,
    negativePrompt: input.negativePrompt,
    aspectRatio: input.aspectRatio || "16:9",
    duration: input.durationSeconds,
    resolution: input.resolution || "720p",
  }),
  mapImageBody: (input: GenerateImageInput) => ({
    prompt: input.prompt,
    negativePrompt: input.negativePrompt,
    aspectRatio: input.aspectRatio || "16:9",
  }),
});
