import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth-helpers";
import { withApi, jsonOk } from "@/lib/api";

export async function GET(request: NextRequest) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const type = request.nextUrl.searchParams.get("type");
    const projectId = request.nextUrl.searchParams.get("projectId");
    const assets = await prisma.asset.findMany({
      where: {
        userId: user.id,
        ...(type ? { type: type as never } : {}),
        ...(projectId ? { projectId } : {}),
      },
      orderBy: { createdAt: "desc" },
    });
    return jsonOk({ assets });
  });
}
