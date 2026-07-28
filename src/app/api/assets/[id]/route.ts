import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser, AuthError } from "@/lib/auth-helpers";
import { withApi, jsonOk } from "@/lib/api";
import { deleteObject } from "@/lib/s3";

type Ctx = { params: Promise<{ id: string }> };

export async function DELETE(request: NextRequest, ctx: Ctx) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const { id } = await ctx.params;
    const asset = await prisma.asset.findFirst({ where: { id, userId: user.id } });
    if (!asset) throw new AuthError("Not found", 404);
    await deleteObject(asset.key).catch(() => undefined);
    await prisma.asset.delete({ where: { id } });
    return jsonOk({ ok: true });
  });
}
