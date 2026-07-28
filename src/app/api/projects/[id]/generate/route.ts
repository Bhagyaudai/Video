import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser, AuthError } from "@/lib/auth-helpers";
import { withApi, parseJson, jsonOk } from "@/lib/api";
import { StartGenerationSchema } from "@/lib/validators/schemas";
import { enqueueOrRun } from "@/lib/queue/run-inline";
import { adjustCredits, estimateProjectCost } from "@/lib/credits";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, ctx: Ctx) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const { id } = await ctx.params;
    const body = parseJson(
      StartGenerationSchema.partial().extend({
        sceneIds: StartGenerationSchema.shape.sceneIds,
        provider: StartGenerationSchema.shape.provider,
      }),
      (await request.json().catch(() => ({}))) || {}
    );

    const project = await prisma.project.findFirst({
      where: { id, userId: user.id },
      include: { scenes: true },
    });
    if (!project) throw new AuthError("Project not found", 404);

    if (body.provider) {
      await prisma.project.update({
        where: { id },
        data: { provider: body.provider },
      });
    }

    const sceneIds = body.sceneIds?.length
      ? body.sceneIds
      : project.scenes.map((s) => s.id);

    if (!sceneIds.length && !project.musicAnalysis) {
      // kick full pipeline
      const cost = 40;
      await adjustCredits({
        userId: user.id,
        amount: -cost,
        reason: "Full pipeline generation",
        referenceId: id,
      });
      const job = await enqueueOrRun({
        type: "FULL_PIPELINE",
        projectId: id,
        userId: user.id,
        provider: body.provider,
      });
      return jsonOk({ job, mode: "full" });
    }

    if (!sceneIds.length) throw new AuthError("No scenes to generate. Create storyboard first.", 400);

    const cost = estimateProjectCost(sceneIds.length);
    await adjustCredits({
      userId: user.id,
      amount: -cost,
      reason: `Generate ${sceneIds.length} scenes`,
      referenceId: id,
    });
    await prisma.project.update({
      where: { id },
      data: { creditCost: { increment: cost }, status: "GENERATING" },
    });

    if (sceneIds.length === project.scenes.length) {
      const job = await enqueueOrRun({
        type: "FULL_PIPELINE",
        projectId: id,
        userId: user.id,
        provider: body.provider,
      });
      return jsonOk({ job, mode: "full", cost });
    }

    const jobs = [];
    for (const sceneId of sceneIds) {
      jobs.push(
        await enqueueOrRun({
          type: "SCENE_GENERATION",
          projectId: id,
          userId: user.id,
          sceneId,
        })
      );
    }
    return jsonOk({ jobs, mode: "scenes", cost });
  });
}
