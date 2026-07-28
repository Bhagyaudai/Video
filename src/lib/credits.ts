import { prisma } from "@/lib/db";

export async function adjustCredits(params: {
  userId: string;
  amount: number;
  reason: string;
  referenceId?: string;
}) {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUniqueOrThrow({ where: { id: params.userId } });
    const next = user.credits + params.amount;
    if (next < 0) {
      throw new Error("Insufficient credits");
    }
    const updated = await tx.user.update({
      where: { id: params.userId },
      data: { credits: next },
    });
    await tx.creditLedger.create({
      data: {
        userId: params.userId,
        amount: params.amount,
        balance: next,
        reason: params.reason,
        referenceId: params.referenceId,
      },
    });
    return updated;
  });
}

export function estimateProjectCost(sceneCount: number) {
  return Math.max(10, sceneCount * 8);
}
