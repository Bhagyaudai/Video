import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ensureRedis } from "@/lib/redis";

export async function GET() {
  const checks: Record<string, string> = { app: "ok" };
  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.database = "ok";
  } catch {
    checks.database = "error";
  }
  try {
    const redis = await ensureRedis();
    const pong = await redis.ping();
    checks.redis = pong === "PONG" ? "ok" : "error";
  } catch {
    checks.redis = "error";
  }
  const ok = checks.database === "ok";
  return NextResponse.json(
    { status: ok ? "healthy" : "degraded", checks, timestamp: new Date().toISOString() },
    { status: ok ? 200 : 503 }
  );
}
