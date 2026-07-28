import { nanoid } from "nanoid";
import {
  AIProvider,
  GenerateImageInput,
  GenerateVideoInput,
  ProviderJobResult,
  ProviderName,
  assertProviderConfigured,
} from "./base";

type HttpProviderConfig = {
  name: ProviderName;
  envKey: string;
  baseUrl: string;
  videoPath: string;
  imagePath: string;
  statusPath: (jobId: string) => string;
  cancelPath: (jobId: string) => string;
  mapVideoBody: (input: GenerateVideoInput, apiKey: string) => unknown;
  mapImageBody: (input: GenerateImageInput, apiKey: string) => unknown;
  parseCreate?: (data: unknown) => ProviderJobResult;
  parseStatus?: (data: unknown, jobId: string) => ProviderJobResult;
  authHeader?: (apiKey: string) => Record<string, string>;
};

async function httpJson(
  url: string,
  options: RequestInit & { apiKey: string; authHeader?: (k: string) => Record<string, string> }
) {
  const auth = options.authHeader?.(options.apiKey) || {
    Authorization: `Bearer ${options.apiKey}`,
  };
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...auth,
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  let data: unknown = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }
  if (!res.ok) {
    throw new Error(`Provider HTTP ${res.status}: ${text.slice(0, 300)}`);
  }
  return data;
}

function defaultParseCreate(data: unknown): ProviderJobResult {
  const d = data as Record<string, unknown>;
  const jobId = String(d.id || d.job_id || d.task_id || nanoid());
  return { jobId, status: "queued", progress: 0, raw: data };
}

function defaultParseStatus(data: unknown, jobId: string): ProviderJobResult {
  const d = data as Record<string, unknown>;
  const statusRaw = String(d.status || d.state || "running").toLowerCase();
  let status: ProviderJobResult["status"] = "running";
  if (["succeeded", "success", "completed", "complete", "done"].includes(statusRaw)) {
    status = "succeeded";
  } else if (["failed", "error", "canceled", "cancelled"].includes(statusRaw)) {
    status = statusRaw.startsWith("cancel") ? "cancelled" : "failed";
  } else if (["queued", "pending", "created"].includes(statusRaw)) {
    status = "queued";
  }
  const output =
    (d.output_url as string) ||
    (d.video_url as string) ||
    (d.image_url as string) ||
    ((d.output as Record<string, string>)?.url);
  return {
    jobId,
    status,
    progress: Number(d.progress ?? (status === "succeeded" ? 100 : 50)),
    outputUrl: output,
    error: (d.error as string) || (d.message as string),
    raw: data,
  };
}

export function createHttpProvider(config: HttpProviderConfig): AIProvider {
  return {
    name: config.name,
    async generateVideo(input) {
      const apiKey = assertProviderConfigured(config.envKey, config.name);
      const data = await httpJson(`${config.baseUrl}${config.videoPath}`, {
        method: "POST",
        body: JSON.stringify(config.mapVideoBody(input, apiKey)),
        apiKey,
        authHeader: config.authHeader,
      });
      return (config.parseCreate || defaultParseCreate)(data);
    },
    async generateImage(input) {
      const apiKey = assertProviderConfigured(config.envKey, config.name);
      const data = await httpJson(`${config.baseUrl}${config.imagePath}`, {
        method: "POST",
        body: JSON.stringify(config.mapImageBody(input, apiKey)),
        apiKey,
        authHeader: config.authHeader,
      });
      return (config.parseCreate || defaultParseCreate)(data);
    },
    async getStatus(jobId) {
      const apiKey = assertProviderConfigured(config.envKey, config.name);
      const data = await httpJson(`${config.baseUrl}${config.statusPath(jobId)}`, {
        method: "GET",
        apiKey,
        authHeader: config.authHeader,
      });
      return (config.parseStatus || defaultParseStatus)(data, jobId);
    },
    async cancelJob(jobId) {
      const apiKey = assertProviderConfigured(config.envKey, config.name);
      try {
        const data = await httpJson(`${config.baseUrl}${config.cancelPath(jobId)}`, {
          method: "POST",
          body: JSON.stringify({}),
          apiKey,
          authHeader: config.authHeader,
        });
        return {
          jobId,
          status: "cancelled",
          raw: data,
        };
      } catch (error) {
        return {
          jobId,
          status: "failed",
          error: error instanceof Error ? error.message : "Cancel failed",
        };
      }
    },
  };
}
