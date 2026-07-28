import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth-helpers";
import { withApi, parseJson, jsonOk } from "@/lib/api";
import { CreateProjectSchema } from "@/lib/validators/schemas";
import { sanitizePrompt } from "@/lib/security/sanitize";

export async function GET(request: NextRequest) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const projects = await prisma.project.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
      include: {
        _count: { select: { scenes: true, assets: true } },
      },
    });
    return jsonOk({ projects });
  });
}

export async function POST(request: NextRequest) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const body = parseJson(CreateProjectSchema, await request.json());
    const project = await prisma.project.create({
      data: {
        title: body.title,
        description: body.description,
        aspectRatio: body.aspectRatio,
        resolution: body.resolution,
        fps: body.fps,
        provider: body.provider,
        prompt: body.prompt ? sanitizePrompt(body.prompt) : undefined,
        lyrics: body.lyrics ? sanitizePrompt(body.lyrics, 20000) : undefined,
        negativePrompt: body.negativePrompt
          ? sanitizePrompt(body.negativePrompt, 2000)
          : undefined,
        userId: user.id,
      },
    });
    return jsonOk({ project }, { status: 201 });
  });
}
