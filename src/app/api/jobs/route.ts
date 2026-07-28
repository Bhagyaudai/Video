import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth-helpers";
import { withApi, jsonOk } from "@/lib/api";

export async function GET(request: NextRequest) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const jobs = await prisma.job.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return jsonOk({ jobs });
  });
}
