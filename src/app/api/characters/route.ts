import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth-helpers";
import { withApi, parseJson, jsonOk } from "@/lib/api";
import { CreateCharacterSchema } from "@/lib/validators/schemas";
import { sanitizePrompt } from "@/lib/security/sanitize";

export async function GET(request: NextRequest) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const characters = await prisma.character.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
    });
    return jsonOk({ characters });
  });
}

export async function POST(request: NextRequest) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const body = parseJson(CreateCharacterSchema, await request.json());
    const character = await prisma.character.create({
      data: {
        userId: user.id,
        name: body.name,
        description: body.description ? sanitizePrompt(body.description) : undefined,
        referenceUrls: body.referenceUrls,
        faceDescription: body.faceDescription,
        clothing: body.clothing,
        hijab: body.hijab,
        hairstyle: body.hairstyle,
        accessories: body.accessories,
        colors: body.colors,
        proportions: body.proportions,
        consistencyLock: {
          face: true,
          clothes: true,
          hijab: true,
          hairstyle: true,
          accessories: true,
          colors: true,
          proportions: true,
        },
      },
    });
    return jsonOk({ character }, { status: 201 });
  });
}
