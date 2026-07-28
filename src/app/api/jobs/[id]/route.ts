import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser, AuthError } from "@/lib/auth-helpers";
import { withApi, jsonOk } from "@/lib/api";
import { getProvider } from "@/providers";
import { ProviderName } from "@prisma/client";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, ctx: Ctx) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const { id } = await ctx.params;
    const job = await prisma.job.findFirst({ where: { id, userId: user.id } });
    if (!job) throw new AuthError("Not found", 404);
    return jsonOk({ job });
  });
}

export async function DELETE(request: NextRequest, ctx: Ctx) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const { id } = await ctx.params;
    const job = await prisma.job.findFirst({ where: { id, userId: user.id } });
    if (!job) throw new AuthError("Not found", 404);
    if (job.provider && job.providerJobId) {
      await getProvider(job.provider as ProviderName)
        .cancelJob(job.providerJobId)
        .catch(() => undefined);
    }
    const updated = await prisma.job.update({
      where: { id },
      data: { status: "CANCELLED" },
    });
    return jsonOk({ job: updated });
  });
}
