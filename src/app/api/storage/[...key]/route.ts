import { NextRequest } from "next/server";
import { createReadStream, existsSync, statSync } from "fs";
import { resolveLocalPath } from "@/lib/s3";
import { Readable } from "stream";

type Ctx = { params: Promise<{ key: string[] }> };

export async function GET(_request: NextRequest, ctx: Ctx) {
  const { key: parts } = await ctx.params;
  const key = parts.map(decodeURIComponent).join("/");
  const path = resolveLocalPath(key);
  if (!existsSync(path)) {
    return new Response("Not found", { status: 404 });
  }
  const stat = statSync(path);
  const stream = createReadStream(path);
  const ext = key.split(".").pop()?.toLowerCase();
  const mime =
    ext === "mp4"
      ? "video/mp4"
      : ext === "mp3"
        ? "audio/mpeg"
        : ext === "wav"
          ? "audio/wav"
          : ext === "png"
            ? "image/png"
            : ext === "jpg" || ext === "jpeg"
              ? "image/jpeg"
              : ext === "webp"
                ? "image/webp"
                : "application/octet-stream";

  return new Response(Readable.toWeb(stream) as ReadableStream, {
    headers: {
      "Content-Type": mime,
      "Content-Length": String(stat.size),
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
