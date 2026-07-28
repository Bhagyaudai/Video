import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser, AuthError } from "@/lib/auth-helpers";
import { withApi, parseJson, jsonOk } from "@/lib/api";
import { GenerateStorySchema } from "@/lib/validators/schemas";
import { enqueueOrRun } from "@/lib/queue/run-inline";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, ctx: Ctx) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const { id } = await ctx.params;
    const body = parseJson(GenerateStorySchema.partial().extend({
      style: GenerateStorySchema.shape.style,
      tone: GenerateStorySchema.shape.tone,
    }), (await request.json().catch(() => ({}))) || {});

    const project = await prisma.project.findFirst({
      where: { id, userId: user.id },
    });
    if (!project) throw new AuthError("Project not found", 404);
    if (!project.musicAnalysis) throw new AuthError("Analyze music first", 400);

    const job = await enqueueOrRun({
      type: "STORY_GENERATION",
      projectId: id,
      userId: user.id,
      style: body.style,
      tone: body.tone,
    });

    return jsonOk({ job });
  });
}
