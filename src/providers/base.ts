export type ProviderName =
  | "VEO"
  | "RUNWAY"
  | "KLING"
  | "PIXVERSE"
  | "HAILUO"
  | "PIKA"
  | "LTX"
  | "WAN"
  | "MOCK";

export type JobProgressStatus = "queued" | "running" | "succeeded" | "failed" | "cancelled";

export interface GenerateVideoInput {
  prompt: string;
  negativePrompt?: string;
  durationSeconds: number;
  aspectRatio?: string;
  resolution?: string;
  fps?: number;
  referenceImages?: string[];
  seed?: number;
  webhookUrl?: string;
  metadata?: Record<string, unknown>;
}

export interface GenerateImageInput {
  prompt: string;
  negativePrompt?: string;
  aspectRatio?: string;
  referenceImages?: string[];
  seed?: number;
  metadata?: Record<string, unknown>;
}

export interface ProviderJobResult {
  jobId: string;
  status: JobProgressStatus;
  progress?: number;
  outputUrl?: string;
  thumbnailUrl?: string;
  error?: string;
  raw?: unknown;
}

export interface AIProvider {
  readonly name: ProviderName;
  generateVideo(input: GenerateVideoInput): Promise<ProviderJobResult>;
  generateImage(input: GenerateImageInput): Promise<ProviderJobResult>;
  getStatus(jobId: string): Promise<ProviderJobResult>;
  cancelJob(jobId: string): Promise<ProviderJobResult>;
}

export function assertProviderConfigured(envKey: string, provider: string) {
  const value = process.env[envKey];
  if (!value) {
    throw new Error(`${provider} is not configured. Set ${envKey} or use MOCK provider.`);
  }
  return value;
}
