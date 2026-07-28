import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser, AuthError } from "@/lib/auth-helpers";
import { withApi, parseJson, jsonOk } from "@/lib/api";
import { SceneUpdateSchema } from "@/lib/validators/schemas";
import { sanitizePrompt } from "@/lib/security/sanitize";
import { enqueueOrRun } from "@/lib/queue/run-inline";
import { adjustCredits } from "@/lib/credits";

type Ctx = { params: Promise<{ id: string; sceneId: string }> };

async function ownedScene(userId: string, projectId: string, sceneId: string) {
  const project = await prisma.project.findFirst({ where: { id: projectId, userId } });
  if (!project) throw new AuthError("Project not found", 404);
  const scene = await prisma.scene.findFirst({ where: { id: sceneId, projectId } });
  if (!scene) throw new AuthError("Scene not found", 404);
  return { project, scene };
}

export async function GET(request: NextRequest, ctx: Ctx) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const { id, sceneId } = await ctx.params;
    const { scene } = await ownedScene(user.id, id, sceneId);
    return jsonOk({ scene });
  });
}

export async function PATCH(request: NextRequest, ctx: Ctx) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const { id, sceneId } = await ctx.params;
    await ownedScene(user.id, id, sceneId);
    const body = parseJson(SceneUpdateSchema, await request.json());

    const data: Record<string, unknown> = { ...body };
    if (body.prompt) data.prompt = sanitizePrompt(body.prompt);
    if (body.negativePrompt) data.negativePrompt = sanitizePrompt(body.negativePrompt, 2000);
    if (body.startTime != null && body.endTime != null) {
      data.duration = Math.max(0.1, body.endTime - body.startTime);
    }

    const scene = await prisma.scene.update({ where: { id: sceneId }, data });
    return jsonOk({ scene });
  });
}

export async function POST(request: NextRequest, ctx: Ctx) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const { id, sceneId } = await ctx.params;
    const { scene } = await ownedScene(user.id, id, sceneId);
    const body = await request.json().catch(() => ({}));
    const action = String((body as { action?: string }).action || "regenerate");

    if (action === "duplicate") {
      const copy = await prisma.scene.create({
        data: {
          projectId: id,
          chapterId: scene.chapterId,
          order: scene.order + 1,
          title: `${scene.title} Copy`,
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
      await prisma.scene.updateMany({
        where: { projectId: id, order: { gt: scene.order }, id: { not: copy.id } },
        data: { order: { increment: 1 } },
      });
      return jsonOk({ scene: copy }, { status: 201 });
    }

    if (action === "split") {
      const mid = scene.startTime + scene.duration / 2;
      await prisma.scene.update({
        where: { id: sceneId },
        data: { endTime: mid, duration: mid - scene.startTime },
      });
      const second = await prisma.scene.create({
        data: {
          projectId: id,
          chapterId: scene.chapterId,
          order: scene.order + 1,
          title: `${scene.title} B`,
          startTime: mid,
          endTime: scene.endTime,
          duration: scene.endTime - mid,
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
      return jsonOk({ scenes: [sceneId, second.id] });
    }

    await adjustCredits({
      userId: user.id,
      amount: -8,
      reason: "Regenerate scene",
      referenceId: sceneId,
    });
    const job = await enqueueOrRun({
      type: "SCENE_GENERATION",
      projectId: id,
      userId: user.id,
      sceneId,
    });
    return jsonOk({ job });
  });
}

export async function DELETE(request: NextRequest, ctx: Ctx) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const { id, sceneId } = await ctx.params;
    await ownedScene(user.id, id, sceneId);
    await prisma.scene.delete({ where: { id: sceneId } });
    return jsonOk({ ok: true });
  });
}
