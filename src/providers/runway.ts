import { createHttpProvider } from "./http-provider";
import { GenerateImageInput, GenerateVideoInput } from "./base";

export const RunwayProvider = createHttpProvider({
  name: "RUNWAY",
  envKey: "RUNWAY_API_KEY",
  baseUrl: "https://api.dev.runwayml.com/v1",
  videoPath: "/image_to_video",
  imagePath: "/text_to_image",
  statusPath: (id) => `/tasks/${id}`,
  cancelPath: (id) => `/tasks/${id}/cancel`,
  mapVideoBody: (input: GenerateVideoInput) => ({
    promptText: input.prompt,
    duration: Math.min(10, Math.max(2, Math.round(input.durationSeconds))),
    ratio: input.aspectRatio === "9:16" ? "720:1280" : "1280:720",
    model: "gen3a_turbo",
    ...(input.referenceImages?.[0]
      ? { promptImage: input.referenceImages[0] }
      : {}),
  }),
  mapImageBody: (input: GenerateImageInput) => ({
    promptText: input.prompt,
    ratio: input.aspectRatio === "9:16" ? "720:1280" : "1280:720",
    model: "gen4_image",
  }),
  parseCreate: (data) => {
    const d = data as { id?: string };
    return { jobId: String(d.id), status: "queued", progress: 0, raw: data };
  },
  parseStatus: (data, jobId) => {
    const d = data as {
      status?: string;
      progress?: number;
      output?: string[];
      failure?: string;
    };
    const statusMap: Record<string, "queued" | "running" | "succeeded" | "failed" | "cancelled"> = {
      PENDING: "queued",
      THROTTLED: "queued",
      RUNNING: "running",
      SUCCEEDED: "succeeded",
      FAILED: "failed",
      CANCELLED: "cancelled",
    };
    const status = statusMap[String(d.status || "").toUpperCase()] || "running";
    return {
      jobId,
      status,
      progress: d.progress ?? (status === "succeeded" ? 100 : 50),
      outputUrl: d.output?.[0],
      error: d.failure,
      raw: data,
    };
  },
});
