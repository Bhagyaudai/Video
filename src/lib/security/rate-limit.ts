import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ensureRedis } from "@/lib/redis";

const WINDOW_MS = Number(process.env.RATE_LIMIT_WINDOW_MS || 60000);
const MAX = Number(process.env.RATE_LIMIT_MAX || 120);

export async function rateLimit(
  request: NextRequest,
  options?: { key?: string; max?: number; windowMs?: number }
): Promise<{ success: boolean; remaining: number; reset: number }> {
  const max = options?.max ?? MAX;
  const windowMs = options?.windowMs ?? WINDOW_MS;
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  const key = `rl:${options?.key || "api"}:${ip}`;
  const now = Date.now();

  try {
    const redis = await ensureRedis();
    const count = await redis.incr(key);
    if (count === 1) {
      await redis.pexpire(key, windowMs);
    }
    const ttl = await redis.pttl(key);
    return {
      success: count <= max,
      remaining: Math.max(0, max - count),
      reset: now + (ttl > 0 ? ttl : windowMs),
    };
  } catch {
    // Fallback to DB-backed rate limiting
    const existing = await prisma.apiRateLimit.findUnique({ where: { key } });
    if (!existing || now - existing.windowStart.getTime() > windowMs) {
      await prisma.apiRateLimit.upsert({
        where: { key },
        create: { key, count: 1, windowStart: new Date(now) },
        update: { count: 1, windowStart: new Date(now) },
      });
      return { success: true, remaining: max - 1, reset: now + windowMs };
    }
    const updated = await prisma.apiRateLimit.update({
      where: { key },
      data: { count: { increment: 1 } },
    });
    return {
      success: updated.count <= max,
      remaining: Math.max(0, max - updated.count),
      reset: existing.windowStart.getTime() + windowMs,
    };
  }
}

export function rateLimitResponse(reset: number) {
  return NextResponse.json(
    { error: "Too many requests. Please try again later." },
    {
      status: 429,
      headers: {
        "Retry-After": String(Math.ceil((reset - Date.now()) / 1000)),
      },
    }
  );
}
