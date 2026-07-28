import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser, AuthError } from "@/lib/auth-helpers";
import { withApi, parseJson, jsonOk } from "@/lib/api";
import { AttachCharacterSchema } from "@/lib/validators/schemas";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, ctx: Ctx) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const { id } = await ctx.params;
    const project = await prisma.project.findFirst({ where: { id, userId: user.id } });
    if (!project) throw new AuthError("Project not found", 404);
    const characters = await prisma.projectCharacter.findMany({
      where: { projectId: id },
      include: { character: true },
    });
    return jsonOk({ characters });
  });
}

export async function POST(request: NextRequest, ctx: Ctx) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const { id } = await ctx.params;
    const project = await prisma.project.findFirst({ where: { id, userId: user.id } });
    if (!project) throw new AuthError("Project not found", 404);
    const body = parseJson(AttachCharacterSchema, await request.json());
    const character = await prisma.character.findFirst({
      where: { id: body.characterId, userId: user.id },
    });
    if (!character) throw new AuthError("Character not found", 404);

    const link = await prisma.projectCharacter.upsert({
      where: {
        projectId_characterId: { projectId: id, characterId: body.characterId },
      },
      create: { projectId: id, characterId: body.characterId, role: body.role },
      update: { role: body.role },
      include: { character: true },
    });
    return jsonOk({ character: link }, { status: 201 });
  });
}
