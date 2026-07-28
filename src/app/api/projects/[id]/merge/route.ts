import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser, AuthError } from "@/lib/auth-helpers";
import { withApi, jsonOk } from "@/lib/api";
import { enqueueOrRun } from "@/lib/queue/run-inline";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, ctx: Ctx) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const { id } = await ctx.params;
    const project = await prisma.project.findFirst({
      where: { id, userId: user.id },
      include: { scenes: { where: { status: "COMPLETED" } } },
    });
    if (!project) throw new AuthError("Project not found", 404);
    if (!project.scenes.length) throw new AuthError("No completed scenes", 400);

    const job = await enqueueOrRun({
      type: "VIDEO_MERGE",
      projectId: id,
      userId: user.id,
    });
    return jsonOk({ job });
  });
}
