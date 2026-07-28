import { createHttpProvider } from "./http-provider";
import { GenerateImageInput, GenerateVideoInput } from "./base";

export const KlingProvider = createHttpProvider({
  name: "KLING",
  envKey: "KLING_API_KEY",
  baseUrl: "https://api.klingai.com/v1",
  videoPath: "/videos/text2video",
  imagePath: "/images/generations",
  statusPath: (id) => `/videos/text2video/${id}`,
  cancelPath: (id) => `/videos/text2video/${id}/cancel`,
  mapVideoBody: (input: GenerateVideoInput) => ({
    model_name: "kling-v2",
    prompt: input.prompt,
    negative_prompt: input.negativePrompt,
    duration: String(Math.min(10, Math.max(5, Math.round(input.durationSeconds)))),
    aspect_ratio: input.aspectRatio || "16:9",
    mode: "std",
  }),
  mapImageBody: (input: GenerateImageInput) => ({
    model_name: "kling-image",
    prompt: input.prompt,
    negative_prompt: input.negativePrompt,
    aspect_ratio: input.aspectRatio || "16:9",
  }),
});
