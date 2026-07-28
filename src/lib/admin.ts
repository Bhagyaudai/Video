import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth-helpers";
import { withApi, jsonOk } from "@/lib/api";
import { adjustCredits } from "@/lib/credits";
import { AuthError } from "@/lib/auth-helpers";
import { listProviders } from "@/providers";

export async function GET(request: NextRequest) {
  return withApi(request, async () => {
    await requireAdmin();
    const path = request.nextUrl.pathname;
    // This route file is only /api/admin root — specific routes below
    void path;
    return jsonOk({ ok: true });
  });
}

// users
export async function adminUsers() {
  return prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      credits: true,
      createdAt: true,
      _count: { select: { projects: true, jobs: true } },
    },
  });
}

export async function adminGrantCredits(userId: string, amount: number, reason: string) {
  if (!Number.isFinite(amount) || amount === 0) throw new AuthError("Invalid amount", 400);
  return adjustCredits({ userId, amount, reason });
}

export async function adminJobs() {
  return prisma.job.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { user: { select: { email: true, name: true } } },
  });
}

export async function adminLogs() {
  return prisma.systemLog.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
}

export async function adminAnalytics() {
  const [users, projects, jobs, completed, failed, credits] = await Promise.all([
    prisma.user.count(),
    prisma.project.count(),
    prisma.job.count(),
    prisma.project.count({ where: { status: "COMPLETED" } }),
    prisma.job.count({ where: { status: "FAILED" } }),
    prisma.creditLedger.aggregate({ _sum: { amount: true } }),
  ]);
  const recentProjects = await prisma.project.groupBy({
    by: ["status"],
    _count: true,
  });
  return {
    users,
    projects,
    jobs,
    completed,
    failed,
    creditVolume: credits._sum.amount || 0,
    projectsByStatus: recentProjects,
    providers: listProviders(),
  };
}

export { listProviders };
