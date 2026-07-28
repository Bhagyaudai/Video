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
    });
    if (!project) throw new AuthError("Project not found", 404);
    if (!project.musicAssetId) throw new AuthError("Upload music first", 400);

    const job = await enqueueOrRun({
      type: "MUSIC_ANALYSIS",
      projectId: id,
      userId: user.id,
      assetId: project.musicAssetId,
    });

    return jsonOk({ job });
  });
}
