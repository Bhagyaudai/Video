import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { systemLog } from "@/lib/logger";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const jobId = String((body as { jobId?: string; id?: string }).jobId || (body as { id?: string }).id || "");
  const status = String((body as { status?: string }).status || "");
  const outputUrl = (body as { outputUrl?: string }).outputUrl;

  await systemLog({
    level: "info",
    category: "webhooks",
    message: "Provider webhook received",
    meta: body as object,
  });

  if (jobId) {
    const scene = await prisma.scene.findFirst({ where: { providerJobId: jobId } });
    if (scene && status) {
      const mapped =
        ["succeeded", "completed", "success"].includes(status.toLowerCase())
          ? "COMPLETED"
          : ["failed", "error"].includes(status.toLowerCase())
            ? "FAILED"
            : ["cancelled", "canceled"].includes(status.toLowerCase())
              ? "CANCELLED"
              : "GENERATING";
      await prisma.scene.update({
        where: { id: scene.id },
        data: {
          status: mapped,
          ...(outputUrl ? { outputUrl } : {}),
        },
      });
    }
  }

  return NextResponse.json({ ok: true });
}
