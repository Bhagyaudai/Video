import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth-helpers";
import { withApi, jsonOk } from "@/lib/api";

export async function GET(request: NextRequest) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const notifications = await prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return jsonOk({ notifications });
  });
}

export async function PATCH(request: NextRequest) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const body = (await request.json()) as { ids?: string[]; all?: boolean };
    if (body.all) {
      await prisma.notification.updateMany({
        where: { userId: user.id, read: false },
        data: { read: true },
      });
    } else if (body.ids?.length) {
      await prisma.notification.updateMany({
        where: { userId: user.id, id: { in: body.ids } },
        data: { read: true },
      });
    }
    return jsonOk({ ok: true });
  });
}
