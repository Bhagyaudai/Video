import { Worker } from "bullmq";
import { getQueueConnection, QUEUE_NAMES, PipelineJobData } from "../src/lib/queue";
import { processPipelineJob } from "../src/lib/video/pipeline";

async function main() {
  const concurrency = Number(process.env.WORKER_CONCURRENCY || 2);
  console.log(`[worker] starting AMVS pipeline worker (concurrency=${concurrency})`);

  const worker = new Worker(
    QUEUE_NAMES.pipeline,
    async (job) => {
      console.log(`[worker] processing ${job.name} ${job.id}`);
      const data = job.data as PipelineJobData & { dbJobId?: string };
      await processPipelineJob(data);
    },
    {
      connection: getQueueConnection(),
      concurrency,
    }
  );

  worker.on("completed", (job) => {
    console.log(`[worker] completed ${job.id}`);
  });
  worker.on("failed", (job, err) => {
    console.error(`[worker] failed ${job?.id}`, err.message);
  });

  process.on("SIGINT", async () => {
    await worker.close();
    process.exit(0);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
