import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser, AuthError } from "@/lib/auth-helpers";
import { withApi, jsonOk } from "@/lib/api";
import { uploadBuffer } from "@/lib/s3";
import { sanitizeFilename } from "@/lib/security/sanitize";
import { AssetType } from "@prisma/client";
import { parseBuffer } from "music-metadata";

const ALLOWED: Record<string, AssetType> = {
  music: "MUSIC",
  character: "CHARACTER",
  logo: "LOGO",
  background: "BACKGROUND",
  other: "OTHER",
};

export async function POST(request: NextRequest) {
  return withApi(
    request,
    async () => {
      const { user } = await requireUser();
      const form = await request.formData();
      const file = form.get("file");
      const typeKey = String(form.get("type") || "other");
      const projectId = form.get("projectId") ? String(form.get("projectId")) : undefined;
      const name = form.get("name") ? String(form.get("name")) : undefined;

      if (!(file instanceof File)) {
        throw new AuthError("file is required", 400);
      }
      const assetType = ALLOWED[typeKey];
      if (!assetType) throw new AuthError("Invalid asset type", 400);

      if (projectId) {
        const project = await prisma.project.findFirst({
          where: { id: projectId, userId: user.id },
        });
        if (!project) throw new AuthError("Project not found", 404);
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      if (buffer.length > 100 * 1024 * 1024) {
        throw new AuthError("File too large (max 100MB)", 400);
      }

      const filename = sanitizeFilename(name || file.name || "upload.bin");
      const uploaded = await uploadBuffer(buffer, {
        filename,
        mimeType: file.type || "application/octet-stream",
        folder: `users/${user.id}/${typeKey}`,
      });

      let duration: number | undefined;
      let width: number | undefined;
      let height: number | undefined;
      if (assetType === "MUSIC" || file.type.startsWith("audio/")) {
        try {
          const meta = await parseBuffer(buffer);
          duration = meta.format.duration;
        } catch {
          // ignore
        }
      }

      const asset = await prisma.asset.create({
        data: {
          userId: user.id,
          projectId,
          type: assetType,
          name: filename,
          url: uploaded.url,
          key: uploaded.key,
          mimeType: file.type || "application/octet-stream",
          size: buffer.length,
          duration,
          width,
          height,
        },
      });

      if (projectId && assetType === "MUSIC") {
        await prisma.project.update({
          where: { id: projectId },
          data: { musicAssetId: asset.id },
        });
      }
      if (projectId && assetType === "LOGO") {
        await prisma.project.update({
          where: { id: projectId },
          data: { logoAssetId: asset.id },
        });
      }

      return jsonOk({ asset }, { status: 201 });
    },
    { rateKey: "upload", max: 30 }
  );
}
