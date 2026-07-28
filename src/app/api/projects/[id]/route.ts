import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser, AuthError } from "@/lib/auth-helpers";
import { withApi, parseJson, jsonOk } from "@/lib/api";
import { UpdateProjectSchema } from "@/lib/validators/schemas";
import { sanitizePrompt } from "@/lib/security/sanitize";

type Ctx = { params: Promise<{ id: string }> };

async function getOwnedProject(userId: string, id: string) {
  const project = await prisma.project.findFirst({
    where: { id, userId },
    include: {
      scenes: { orderBy: { order: "asc" } },
      chapters: { orderBy: { order: "asc" } },
      assets: true,
      characters: { include: { character: true } },
      versions: { orderBy: { createdAt: "desc" }, take: 20 },
      jobs: { orderBy: { createdAt: "desc" }, take: 20 },
    },
  });
  if (!project) throw new AuthError("Project not found", 404);
  return project;
}

export async function GET(request: NextRequest, ctx: Ctx) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const { id } = await ctx.params;
    const project = await getOwnedProject(user.id, id);
    return jsonOk({ project });
  });
}

export async function PATCH(request: NextRequest, ctx: Ctx) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const { id } = await ctx.params;
    await getOwnedProject(user.id, id);
    const body = parseJson(UpdateProjectSchema, await request.json());

    const project = await prisma.project.update({
      where: { id },
      data: {
        ...body,
        prompt: body.prompt ? sanitizePrompt(body.prompt) : body.prompt,
        lyrics: body.lyrics ? sanitizePrompt(body.lyrics, 20000) : body.lyrics,
        negativePrompt: body.negativePrompt
          ? sanitizePrompt(body.negativePrompt, 2000)
          : body.negativePrompt,
        story: body.story ? sanitizePrompt(body.story, 20000) : body.story,
        editorState: body.editorState as object | undefined,
      },
    });
    return jsonOk({ project });
  });
}

export async function DELETE(request: NextRequest, ctx: Ctx) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const { id } = await ctx.params;
    await getOwnedProject(user.id, id);
    await prisma.project.delete({ where: { id } });
    return jsonOk({ ok: true });
  });
}
