import { createHttpProvider } from "./http-provider";
import { GenerateImageInput, GenerateVideoInput } from "./base";

export const WanProvider = createHttpProvider({
  name: "WAN",
  envKey: "WAN_API_KEY",
  baseUrl: "https://dashscope.aliyuncs.com/api/v1/services/aigc",
  videoPath: "/video-generation/video-synthesis",
  imagePath: "/text2image/image-synthesis",
  statusPath: (id) => `/tasks/${id}`,
  cancelPath: (id) => `/tasks/${id}/cancel`,
  mapVideoBody: (input: GenerateVideoInput) => ({
    model: "wanx2.1-t2v-plus",
    input: {
      prompt: input.prompt,
      negative_prompt: input.negativePrompt,
    },
    parameters: {
      size: input.aspectRatio === "9:16" ? "720*1280" : "1280*720",
      duration: Math.min(5, Math.max(3, Math.round(input.durationSeconds))),
    },
  }),
  mapImageBody: (input: GenerateImageInput) => ({
    model: "wanx-v1",
    input: { prompt: input.prompt },
    parameters: {
      size: input.aspectRatio === "9:16" ? "720*1280" : "1280*720",
    },
  }),
  parseCreate: (data) => {
    const d = data as { output?: { task_id?: string }; request_id?: string };
    return {
      jobId: String(d.output?.task_id || d.request_id),
      status: "queued",
      progress: 0,
      raw: data,
    };
  },
  parseStatus: (data, jobId) => {
    const d = data as {
      output?: {
        task_status?: string;
        video_url?: string;
        results?: Array<{ url?: string }>;
        message?: string;
      };
    };
    const raw = String(d.output?.task_status || "").toUpperCase();
    let status: "queued" | "running" | "succeeded" | "failed" | "cancelled" = "running";
    if (raw === "SUCCEEDED") status = "succeeded";
    else if (raw === "FAILED") status = "failed";
    else if (raw === "PENDING") status = "queued";
    else if (raw === "CANCELED" || raw === "CANCELLED") status = "cancelled";
    return {
      jobId,
      status,
      progress: status === "succeeded" ? 100 : 50,
      outputUrl: d.output?.video_url || d.output?.results?.[0]?.url,
      error: d.output?.message,
      raw: data,
    };
  },
});
