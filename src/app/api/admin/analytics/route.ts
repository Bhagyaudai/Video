import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";
import { withApi, jsonOk } from "@/lib/api";
import { adminAnalytics } from "@/lib/admin";

export async function GET(request: NextRequest) {
  return withApi(request, async () => {
    await requireAdmin();
    const analytics = await adminAnalytics();
    return jsonOk({ analytics });
  });
}
