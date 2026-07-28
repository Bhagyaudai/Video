import "dotenv/config";
import { auth } from "../src/lib/auth";
import { prisma } from "../src/lib/db";

async function ensureUser(params: {
  name: string;
  email: string;
  password: string;
  role: "ADMIN" | "USER";
  credits: number;
}) {
  const existing = await prisma.user.findUnique({ where: { email: params.email } });
  if (existing) {
    return prisma.user.update({
      where: { id: existing.id },
      data: { role: params.role, credits: params.credits, name: params.name },
    });
  }

  const result = await auth.api.signUpEmail({
    body: {
      name: params.name,
      email: params.email,
      password: params.password,
    },
  });

  const userId = result.user.id;
  return prisma.user.update({
    where: { id: userId },
    data: { role: params.role, credits: params.credits, emailVerified: true },
  });
}

async function main() {
  await ensureUser({
    name: "Studio Admin",
    email: "admin@amvs.local",
    password: "Admin123!",
    role: "ADMIN",
    credits: 10000,
  });

  await ensureUser({
    name: "Demo Creator",
    email: "creator@amvs.local",
    password: "Creator123!",
    role: "USER",
    credits: 500,
  });

  const providers = [
    "VEO",
    "RUNWAY",
    "KLING",
    "PIXVERSE",
    "HAILUO",
    "PIKA",
    "LTX",
    "WAN",
    "MOCK",
  ] as const;

  for (const [i, name] of providers.entries()) {
    await prisma.providerConfig.upsert({
      where: { name },
      update: { enabled: true, priority: i },
      create: { name, enabled: true, priority: i },
    });
  }

  console.log("Seed complete");
  console.log("admin@amvs.local / Admin123!");
  console.log("creator@amvs.local / Creator123!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
