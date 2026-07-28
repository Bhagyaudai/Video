import { processPipelineJob } from "@/lib/video/pipeline";
import { enqueuePipeline, type PipelineJobData } from "@/lib/queue";

/**
 * Prefer BullMQ when Redis is available; also run inline so `npm run dev`
 * works without a separate worker process.
 */
export async function enqueueOrRun(data: PipelineJobData) {
  try {
    const job = await enqueuePipeline(data);
    if (process.env.INLINE_JOBS !== "false") {
      void processPipelineJob({ ...data, dbJobId: job.id }).catch((err) => {
        console.error("[inline-job]", err);
      });
    }
    return job;
  } catch (error) {
    console.warn("[queue] enqueue failed, running inline", error);
    const { prisma } = await import("@/lib/db");
    const job = await prisma.job.create({
      data: {
        userId: data.userId,
        projectId: data.projectId,
        type: data.type === "FULL_PIPELINE" ? "SCENE_GENERATION" : data.type,
        status: "PENDING",
        payload: data as object,
      },
    });
    void processPipelineJob({ ...data, dbJobId: job.id });
    return job;
  }
}
