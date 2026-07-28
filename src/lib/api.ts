import { NextRequest, NextResponse } from "next/server";
import { ZodSchema } from "zod";
import { rateLimit, rateLimitResponse } from "@/lib/security/rate-limit";
import { AuthError, authErrorResponse } from "@/lib/auth-helpers";

export async function withApi(
  request: NextRequest,
  handler: () => Promise<NextResponse>,
  options?: { rateKey?: string; max?: number }
) {
  try {
    const rl = await rateLimit(request, {
      key: options?.rateKey,
      max: options?.max,
    });
    if (!rl.success) return rateLimitResponse(rl.reset);
    const res = await handler();
    res.headers.set("X-RateLimit-Remaining", String(rl.remaining));
    return res;
  } catch (error) {
    if (error instanceof AuthError) return authErrorResponse(error);
    console.error(error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 }
    );
  }
}

export function parseJson<T>(schema: ZodSchema<T>, data: unknown): T {
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    throw new AuthError(parsed.error.issues.map((e) => e.message).join(", "), 400);
  }
  return parsed.data;
}

export function jsonOk<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}
