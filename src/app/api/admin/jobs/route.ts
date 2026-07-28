import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";
import { withApi, jsonOk } from "@/lib/api";
import { adminJobs } from "@/lib/admin";

export async function GET(request: NextRequest) {
  return withApi(request, async () => {
    await requireAdmin();
    const jobs = await adminJobs();
    return jsonOk({ jobs });
  });
}
