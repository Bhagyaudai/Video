import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser, AuthError } from "@/lib/auth-helpers";
import { withApi, parseJson, jsonOk } from "@/lib/api";
import { UpdateCharacterSchema } from "@/lib/validators/schemas";
import { sanitizePrompt } from "@/lib/security/sanitize";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, ctx: Ctx) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const { id } = await ctx.params;
    const character = await prisma.character.findFirst({ where: { id, userId: user.id } });
    if (!character) throw new AuthError("Not found", 404);
    return jsonOk({ character });
  });
}

export async function PATCH(request: NextRequest, ctx: Ctx) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const { id } = await ctx.params;
    const existing = await prisma.character.findFirst({ where: { id, userId: user.id } });
    if (!existing) throw new AuthError("Not found", 404);
    const body = parseJson(UpdateCharacterSchema, await request.json());
    const character = await prisma.character.update({
      where: { id },
      data: {
        ...body,
        description: body.description ? sanitizePrompt(body.description) : body.description,
      },
    });
    return jsonOk({ character });
  });
}

export async function DELETE(request: NextRequest, ctx: Ctx) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const { id } = await ctx.params;
    const existing = await prisma.character.findFirst({ where: { id, userId: user.id } });
    if (!existing) throw new AuthError("Not found", 404);
    await prisma.character.delete({ where: { id } });
    return jsonOk({ ok: true });
  });
}
