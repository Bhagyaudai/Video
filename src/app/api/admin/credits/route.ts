import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";
import { withApi, jsonOk } from "@/lib/api";
import { adminGrantCredits } from "@/lib/admin";
import { z } from "zod";
import { parseJson } from "@/lib/api";
import { prisma } from "@/lib/db";

const Schema = z.object({
  userId: z.string().cuid(),
  amount: z.number().int(),
  reason: z.string().min(1).max(200),
});

export async function GET(request: NextRequest) {
  return withApi(request, async () => {
    await requireAdmin();
    const ledger = await prisma.creditLedger.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { user: { select: { email: true, name: true } } },
    });
    return jsonOk({ ledger });
  });
}

export async function POST(request: NextRequest) {
  return withApi(request, async () => {
    await requireAdmin();
    const body = parseJson(Schema, await request.json());
    const user = await adminGrantCredits(body.userId, body.amount, body.reason);
    return jsonOk({ user });
  });
}
