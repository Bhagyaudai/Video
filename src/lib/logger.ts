import { prisma } from "@/lib/db";

export async function systemLog(params: {
  level: "info" | "warn" | "error" | "debug";
  category: string;
  message: string;
  meta?: object;
  userId?: string;
}) {
  try {
    await prisma.systemLog.create({
      data: {
        level: params.level,
        category: params.category,
        message: params.message,
        meta: params.meta,
        userId: params.userId,
      },
    });
  } catch (error) {
    console.error("[systemLog]", error);
  }
}
