import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";
import { withApi, jsonOk } from "@/lib/api";
import { listProviders } from "@/providers";
import { prisma } from "@/lib/db";
import { ProviderName } from "@prisma/client";

export async function GET(request: NextRequest) {
  return withApi(request, async () => {
    await requireAdmin();
    const providers = listProviders();
    const configs = await prisma.providerConfig.findMany();
    return jsonOk({ providers, configs });
  });
}

export async function PATCH(request: NextRequest) {
  return withApi(request, async () => {
    await requireAdmin();
    const body = (await request.json()) as {
      name: ProviderName;
      enabled?: boolean;
      priority?: number;
      config?: object;
    };
    const config = await prisma.providerConfig.upsert({
      where: { name: body.name },
      create: {
        name: body.name,
        enabled: body.enabled ?? true,
        priority: body.priority ?? 0,
        config: body.config,
      },
      update: {
        enabled: body.enabled,
        priority: body.priority,
        config: body.config,
      },
    });
    return jsonOk({ config });
  });
}
