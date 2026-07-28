import { Queue, Worker, JobsOptions, QueueEvents } from "bullmq";
import IORedis from "ioredis";
import { prisma } from "@/lib/db";

export const QUEUE_NAMES = {
  pipeline: "amvs-pipeline",
  notifications: "amvs-notifications",
} as const;

let connection: IORedis | null = null;

export function getQueueConnection() {
  if (!connection) {
    connection = new IORedis(process.env.REDIS_URL || "redis://localhost:6379", {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    });
  }
  return connection;
}

let pipelineQueue: Queue | null = null;
let notificationQueue: Queue | null = null;

export function getPipelineQueue() {
  if (!pipelineQueue) {
    pipelineQueue = new Queue(QUEUE_NAMES.pipeline, {
      connection: getQueueConnection(),
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 2000 },
        removeOnComplete: 100,
        removeOnFail: 200,
      },
    });
  }
  return pipelineQueue;
}

export function getNotificationQueue() {
  if (!notificationQueue) {
    notificationQueue = new Queue(QUEUE_NAMES.notifications, {
      connection: getQueueConnection(),
    });
  }
  return notificationQueue;
}

export type PipelineJobData =
  | { type: "MUSIC_ANALYSIS"; projectId: string; userId: string; assetId: string }
  | { type: "STORY_GENERATION"; projectId: string; userId: string; style?: string; tone?: string }
  | { type: "SCENE_GENERATION"; projectId: string; userId: string; sceneId: string }
  | { type: "VIDEO_MERGE"; projectId: string; userId: string }
  | { type: "FULL_PIPELINE"; projectId: string; userId: string; provider?: string };

export async function enqueuePipeline(
  data: PipelineJobData,
  opts?: JobsOptions
) {
  const job = await prisma.job.create({
    data: {
      userId: data.userId,
      projectId: data.projectId,
      type: data.type === "FULL_PIPELINE" ? "SCENE_GENERATION" : data.type,
      status: "PENDING",
      payload: data as object,
      maxAttempts: 3,
    },
  });

  const queue = getPipelineQueue();
  await queue.add(data.type, { ...data, dbJobId: job.id }, opts);
  return job;
}

export async function createNotification(params: {
  userId: string;
  title: string;
  message: string;
  type?: "INFO" | "SUCCESS" | "WARNING" | "ERROR" | "JOB_UPDATE" | "CREDIT_LOW" | "PAYMENT";
  data?: object;
}) {
  return prisma.notification.create({
    data: {
      userId: params.userId,
      title: params.title,
      message: params.message,
      type: params.type || "INFO",
      data: params.data,
    },
  });
}

export { Worker, QueueEvents };
