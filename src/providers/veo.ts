import { createHttpProvider } from "./http-provider";
import { GenerateImageInput, GenerateVideoInput } from "./base";

export const VeoProvider = createHttpProvider({
  name: "VEO",
  envKey: "GOOGLE_VEO_API_KEY",
  baseUrl: "https://generativelanguage.googleapis.com/v1beta",
  videoPath: "/models/veo-2.0-generate-001:predictLongRunning",
  imagePath: "/models/imagen-3.0-generate-002:predict",
  statusPath: (id) => `/operations/${id}`,
  cancelPath: (id) => `/operations/${id}:cancel`,
  authHeader: (apiKey) => ({ "x-goog-api-key": apiKey }),
  mapVideoBody: (input: GenerateVideoInput) => ({
    instances: [
      {
        prompt: input.prompt,
        ...(input.referenceImages?.length
          ? { image: { uri: input.referenceImages[0] } }
          : {}),
      },
    ],
    parameters: {
      aspectRatio: input.aspectRatio || "16:9",
      durationSeconds: input.durationSeconds,
      negativePrompt: input.negativePrompt,
    },
  }),
  mapImageBody: (input: GenerateImageInput) => ({
    instances: [{ prompt: input.prompt }],
    parameters: {
      sampleCount: 1,
      aspectRatio: input.aspectRatio || "16:9",
      negativePrompt: input.negativePrompt,
    },
  }),
  parseCreate: (data) => {
    const d = data as { name?: string; operation?: { name?: string } };
    const jobId = d.name || d.operation?.name || "";
    return { jobId, status: "queued", progress: 0, raw: data };
  },
  parseStatus: (data, jobId) => {
    const d = data as {
      done?: boolean;
      error?: { message?: string };
      response?: { generateVideoResponse?: { generatedSamples?: Array<{ video?: { uri?: string } }> } };
    };
    if (d.error) {
      return { jobId, status: "failed", error: d.error.message, raw: data };
    }
    if (d.done) {
      const url =
        d.response?.generateVideoResponse?.generatedSamples?.[0]?.video?.uri;
      return { jobId, status: "succeeded", progress: 100, outputUrl: url, raw: data };
    }
    return { jobId, status: "running", progress: 40, raw: data };
  },
});
