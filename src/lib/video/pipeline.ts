import { prisma } from "@/lib/db";
import { analyzeMusicFile } from "@/lib/music/analyze";
import { generateStoryPlan } from "@/lib/story/generate";
import { getProvider } from "@/providers";
import { mergeVideoClips } from "@/lib/video/merge";
import { downloadToFile, resolveLocalPath } from "@/lib/s3";
import { createNotification, PipelineJobData } from "@/lib/queue";
import { ProviderName } from "@prisma/client";
import { join } from "path";
import { existsSync, mkdirSync } from "fs";
import { sleep } from "@/lib/utils";

async function updateJob(
  dbJobId: string | undefined,
  data: {
    status?: "PENDING" | "ACTIVE" | "COMPLETED" | "FAILED" | "CANCELLED" | "DELAYED";
    progress?: number;
    result?: object;
    error?: string;
  }
) {
  if (!dbJobId) return;
  await prisma.job.update({
    where: { id: dbJobId },
    data: {
      ...data,
      ...(data.status === "ACTIVE" ? { startedAt: new Date() } : {}),
      ...(data.status === "COMPLETED" || data.status === "FAILED"
        ? { completedAt: new Date() }
        : {}),
      attempts: { increment: data.status === "ACTIVE" ? 1 : 0 },
    },
  });
}

async function resolveAssetPath(asset: { key: string; url: string }) {
  const local = resolveLocalPath(asset.key);
  if (existsSync(local)) return local;
  const dest = join(process.cwd(), ".tmp", "assets", asset.key);
  mkdirSync(join(dest, ".."), { recursive: true });
  await downloadToFile(asset.key, dest);
  return dest;
}

export async function runMusicAnalysis(projectId: string, assetId: string, dbJobId?: string) {
  await updateJob(dbJobId, { status: "ACTIVE", progress: 10 });
  await prisma.project.update({
    where: { id: projectId },
    data: { status: "ANALYZING", progress: 10 },
  });

  const asset = await prisma.asset.findUniqueOrThrow({ where: { id: assetId } });
  const path = await resolveAssetPath(asset);
  const analysis = await analyzeMusicFile(path);

  await prisma.chapter.deleteMany({ where: { projectId } });
  await prisma.chapter.createMany({
    data: analysis.chapters.map((c) => ({
      projectId,
      title: c.title,
      type: c.type,
      startTime: c.startTime,
      endTime: c.endTime,
      energy: c.energy,
      order: c.order,
      description: c.description,
    })),
  });

  await prisma.project.update({
    where: { id: projectId },
    data: {
      musicAnalysis: analysis as object,
      musicAssetId: assetId,
      progress: 25,
      status: "DRAFT",
    },
  });

  await updateJob(dbJobId, { status: "COMPLETED", progress: 100, result: { bpm: analysis.bpm } });
  return analysis;
}

export async function runStoryGeneration(
  projectId: string,
  opts?: { style?: string; tone?: string; dbJobId?: string }
) {
  await updateJob(opts?.dbJobId, { status: "ACTIVE", progress: 10 });
  await prisma.project.update({
    where: { id: projectId },
    data: { status: "STORYBOARDING", progress: 30 },
  });

  const project = await prisma.project.findUniqueOrThrow({
    where: { id: projectId },
    include: {
      characters: { include: { character: true } },
    },
  });

  if (!project.musicAnalysis) {
    throw new Error("Music analysis required before story generation");
  }

  const plan = await generateStoryPlan({
    title: project.title,
    prompt: project.prompt,
    lyrics: project.lyrics,
    analysis: project.musicAnalysis as never,
    characters: project.characters.map((pc) => pc.character),
    style: opts?.style,
    tone: opts?.tone,
  });

  const chapters = await prisma.chapter.findMany({
    where: { projectId },
    orderBy: { order: "asc" },
  });

  await prisma.scene.deleteMany({ where: { projectId } });
  for (const scene of plan.scenes) {
    await prisma.scene.create({
      data: {
        projectId,
        chapterId: chapters[scene.chapterIndex]?.id,
        order: scene.order,
        title: scene.title,
        startTime: scene.startTime,
        endTime: scene.endTime,
        duration: scene.duration,
        prompt: scene.prompt,
        negativePrompt: scene.negativePrompt,
        cameraPrompt: scene.cameraPrompt,
        lightingPrompt: scene.lightingPrompt,
        actionPrompt: scene.actionPrompt,
        backgroundPrompt: scene.backgroundPrompt,
        transitionPrompt: scene.transitionPrompt,
        emotion: scene.emotion,
        transition: scene.transition,
        status: "PENDING",
      },
    });
  }

  await prisma.project.update({
    where: { id: projectId },
    data: {
      story: plan.story,
      storyPlan: plan as object,
      emotionMap: plan.emotionMap,
      cameraPlan: plan.cameraPlan,
      lightingPlan: plan.lightingPlan,
      progress: 45,
      status: "DRAFT",
    },
  });

  await updateJob(opts?.dbJobId, { status: "COMPLETED", progress: 100, result: { scenes: plan.scenes.length } });
  return plan;
}

export async function runSceneGeneration(
  projectId: string,
  sceneId: string,
  dbJobId?: string
) {
  await updateJob(dbJobId, { status: "ACTIVE", progress: 5 });
  const scene = await prisma.scene.findUniqueOrThrow({ where: { id: sceneId } });
  const project = await prisma.project.findUniqueOrThrow({
    where: { id: projectId },
    include: {
      characters: { include: { character: true } },
      assets: { where: { type: { in: ["CHARACTER", "BACKGROUND", "LOGO"] } } },
    },
  });

  const providerName = (scene.provider || project.provider || "MOCK") as ProviderName;
  const provider = getProvider(providerName);

  await prisma.scene.update({
    where: { id: sceneId },
    data: { status: "GENERATING", provider: providerName, errorMessage: null },
  });

  const refs = [
    ...project.characters.flatMap((c) => c.character.referenceUrls),
    ...project.assets.filter((a) => a.type === "CHARACTER").map((a) => a.url),
  ].slice(0, 4);

  let lastError: string | undefined;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const created = await provider.generateVideo({
        prompt: scene.prompt,
        negativePrompt: scene.negativePrompt || undefined,
        durationSeconds: Math.min(12, Math.max(2, scene.duration)),
        aspectRatio: project.aspectRatio,
        resolution: project.resolution,
        fps: project.fps,
        referenceImages: refs,
        metadata: { projectId, sceneId },
      });

      await prisma.scene.update({
        where: { id: sceneId },
        data: { providerJobId: created.jobId, retryCount: attempt },
      });

      // Poll until complete
      for (let i = 0; i < 90; i++) {
        await sleep(1500);
        const status = await provider.getStatus(created.jobId);
        await updateJob(dbJobId, {
          progress: Math.min(95, 10 + Math.round((status.progress || 0) * 0.8)),
        });
        if (status.status === "succeeded" && status.outputUrl) {
          await prisma.scene.update({
            where: { id: sceneId },
            data: {
              status: "COMPLETED",
              outputUrl: status.outputUrl,
              thumbnailUrl: status.thumbnailUrl,
            },
          });
          await updateJob(dbJobId, { status: "COMPLETED", progress: 100, result: status as object });
          return status;
        }
        if (status.status === "failed" || status.status === "cancelled") {
          lastError = status.error || status.status;
          break;
        }
      }
      lastError = lastError || "Timed out waiting for provider";
    } catch (error) {
      lastError = error instanceof Error ? error.message : "Generation failed";
    }
    await sleep(1000 * (attempt + 1));
  }

  await prisma.scene.update({
    where: { id: sceneId },
    data: {
      status: "FAILED",
      errorMessage: lastError,
      retryCount: { increment: 1 },
    },
  });
  await updateJob(dbJobId, { status: "FAILED", error: lastError, progress: 100 });
  throw new Error(lastError);
}

export async function runVideoMerge(projectId: string, dbJobId?: string) {
  await updateJob(dbJobId, { status: "ACTIVE", progress: 10 });
  await prisma.project.update({
    where: { id: projectId },
    data: { status: "MERGING", progress: 85 },
  });

  const project = await prisma.project.findUniqueOrThrow({ where: { id: projectId } });
  const scenes = await prisma.scene.findMany({
    where: { projectId, status: "COMPLETED", outputUrl: { not: null } },
    orderBy: { order: "asc" },
  });
  if (!scenes.length) throw new Error("No completed scenes to merge");

  let audioPath: string | undefined;
  if (project.musicAssetId) {
    const music = await prisma.asset.findUnique({ where: { id: project.musicAssetId } });
    if (music) audioPath = await resolveAssetPath(music);
  }

  const [w, h] = project.resolution.split("x").map(Number);
  const merged = await mergeVideoClips({
    clips: scenes.map((s) => ({
      url: s.outputUrl!,
      duration: s.duration,
      trimStart: s.trimStart,
      trimEnd: s.trimEnd,
      transition: s.transition,
    })),
    audioPath,
    fps: project.fps,
    width: w || 1920,
    height: h || 1080,
    fadeIn: true,
    fadeOut: true,
    crossDissolveSeconds: 0.6,
    motionBlur: true,
    outputName: `${project.id}-final.mp4`,
  });

  await prisma.asset.create({
    data: {
      userId: project.userId,
      projectId,
      type: "FINAL_VIDEO",
      name: `${project.title} Final`,
      url: merged.url,
      key: merged.key,
      mimeType: "video/mp4",
      size: 0,
    },
  });

  await prisma.project.update({
    where: { id: projectId },
    data: {
      finalVideoUrl: merged.url,
      status: "COMPLETED",
      progress: 100,
    },
  });

  await createNotification({
    userId: project.userId,
    type: "SUCCESS",
    title: "Video ready",
    message: `"${project.title}" finished rendering.`,
    data: { projectId, url: merged.url },
  });

  await updateJob(dbJobId, { status: "COMPLETED", progress: 100, result: merged });
  return merged;
}

export async function runFullPipeline(
  projectId: string,
  userId: string,
  provider?: string,
  dbJobId?: string
) {
  await updateJob(dbJobId, { status: "ACTIVE", progress: 5 });
  const project = await prisma.project.findUniqueOrThrow({ where: { id: projectId } });

  if (provider) {
    await prisma.project.update({
      where: { id: projectId },
      data: { provider: provider as ProviderName },
    });
  }

  if (!project.musicAnalysis && project.musicAssetId) {
    await runMusicAnalysis(projectId, project.musicAssetId);
  }
  await runStoryGeneration(projectId);

  await prisma.project.update({
    where: { id: projectId },
    data: { status: "GENERATING", progress: 50 },
  });

  const scenes = await prisma.scene.findMany({
    where: { projectId },
    orderBy: { order: "asc" },
  });

  let completed = 0;
  for (const scene of scenes) {
    await runSceneGeneration(projectId, scene.id);
    completed += 1;
    const progress = 50 + Math.round((completed / scenes.length) * 35);
    await prisma.project.update({
      where: { id: projectId },
      data: { progress },
    });
    await updateJob(dbJobId, { progress });
  }

  await runVideoMerge(projectId);
  await updateJob(dbJobId, { status: "COMPLETED", progress: 100 });
  await createNotification({
    userId,
    type: "JOB_UPDATE",
    title: "Pipeline complete",
    message: `Full generation finished for "${project.title}".`,
    data: { projectId },
  });
}

export async function processPipelineJob(
  data: PipelineJobData & { dbJobId?: string }
) {
  try {
    switch (data.type) {
      case "MUSIC_ANALYSIS":
        return runMusicAnalysis(data.projectId, data.assetId, data.dbJobId);
      case "STORY_GENERATION":
        return runStoryGeneration(data.projectId, {
          style: data.style,
          tone: data.tone,
          dbJobId: data.dbJobId,
        });
      case "SCENE_GENERATION":
        return runSceneGeneration(data.projectId, data.sceneId, data.dbJobId);
      case "VIDEO_MERGE":
        return runVideoMerge(data.projectId, data.dbJobId);
      case "FULL_PIPELINE":
        return runFullPipeline(data.projectId, data.userId, data.provider, data.dbJobId);
      default:
        throw new Error("Unknown job type");
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Job failed";
    await updateJob(data.dbJobId, { status: "FAILED", error: message, progress: 100 });
    await prisma.project.update({
      where: { id: data.projectId },
      data: { status: "FAILED", errorMessage: message },
    }).catch(() => undefined);
    await createNotification({
      userId: data.userId,
      type: "ERROR",
      title: "Job failed",
      message,
      data: { projectId: data.projectId, type: data.type },
    });
    throw error;
  }
}
