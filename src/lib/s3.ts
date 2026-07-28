import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadBucketCommand,
  CreateBucketCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { createWriteStream, createReadStream, existsSync, mkdirSync, writeFileSync, readFileSync, unlinkSync } from "fs";
import { join, dirname } from "path";
import { pipeline } from "stream/promises";
import { Readable } from "stream";
import { nanoid } from "nanoid";

const LOCAL_STORAGE_ROOT = join(process.cwd(), ".storage");

export type UploadResult = {
  key: string;
  url: string;
  bucket: string;
};

function isLocalStorage() {
  return (process.env.STORAGE_DRIVER || "local") === "local";
}

function getS3Client() {
  return new S3Client({
    region: process.env.S3_REGION || "us-east-1",
    endpoint: process.env.S3_ENDPOINT || undefined,
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true",
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
    },
  });
}

function publicUrl(key: string) {
  if (isLocalStorage()) {
    return `/api/storage/${encodeURIComponent(key)}`;
  }
  const base = process.env.S3_PUBLIC_URL || process.env.S3_ENDPOINT || "";
  return `${base.replace(/\/$/, "")}/${key}`;
}

export async function ensureBucket() {
  if (isLocalStorage()) {
    if (!existsSync(LOCAL_STORAGE_ROOT)) {
      mkdirSync(LOCAL_STORAGE_ROOT, { recursive: true });
    }
    return;
  }
  const client = getS3Client();
  const bucket = process.env.S3_BUCKET || "amvs-assets";
  try {
    await client.send(new HeadBucketCommand({ Bucket: bucket }));
  } catch {
    try {
      await client.send(new CreateBucketCommand({ Bucket: bucket }));
    } catch {
      // bucket may already exist or permissions insufficient
    }
  }
}

export async function uploadBuffer(
  buffer: Buffer,
  options: {
    filename: string;
    mimeType: string;
    folder?: string;
  }
): Promise<UploadResult> {
  const folder = options.folder || "uploads";
  const safeName = options.filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  const key = `${folder}/${nanoid(12)}-${safeName}`;
  const bucket = process.env.S3_BUCKET || "amvs-assets";

  if (isLocalStorage()) {
    const fullPath = join(LOCAL_STORAGE_ROOT, key);
    mkdirSync(dirname(fullPath), { recursive: true });
    writeFileSync(fullPath, buffer);
    return { key, url: publicUrl(key), bucket: "local" };
  }

  await ensureBucket();
  const client = getS3Client();
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buffer,
      ContentType: options.mimeType,
    })
  );

  return { key, url: publicUrl(key), bucket };
}

export async function uploadFile(
  filePath: string,
  options: { filename: string; mimeType: string; folder?: string }
): Promise<UploadResult> {
  const buffer = readFileSync(filePath);
  return uploadBuffer(buffer, options);
}

export async function getSignedUploadUrl(key: string, mimeType: string, expiresIn = 3600) {
  if (isLocalStorage()) {
    return `/api/upload/local?key=${encodeURIComponent(key)}`;
  }
  const client = getS3Client();
  const bucket = process.env.S3_BUCKET || "amvs-assets";
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: mimeType,
  });
  return getSignedUrl(client, command, { expiresIn });
}

export async function getSignedDownloadUrl(key: string, expiresIn = 3600) {
  if (isLocalStorage()) {
    return publicUrl(key);
  }
  const client = getS3Client();
  const bucket = process.env.S3_BUCKET || "amvs-assets";
  const command = new GetObjectCommand({ Bucket: bucket, Key: key });
  return getSignedUrl(client, command, { expiresIn });
}

export async function deleteObject(key: string) {
  if (isLocalStorage()) {
    const fullPath = join(LOCAL_STORAGE_ROOT, key);
    if (existsSync(fullPath)) unlinkSync(fullPath);
    return;
  }
  const client = getS3Client();
  const bucket = process.env.S3_BUCKET || "amvs-assets";
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

export function resolveLocalPath(key: string) {
  return join(LOCAL_STORAGE_ROOT, key);
}

export async function downloadToFile(key: string, destPath: string) {
  mkdirSync(dirname(destPath), { recursive: true });
  if (isLocalStorage()) {
    const src = resolveLocalPath(key);
    writeFileSync(destPath, readFileSync(src));
    return destPath;
  }
  const client = getS3Client();
  const bucket = process.env.S3_BUCKET || "amvs-assets";
  const res = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  const body = res.Body;
  if (!body) throw new Error("Empty S3 body");
  await pipeline(body as Readable, createWriteStream(destPath));
  return destPath;
}

export { createReadStream, LOCAL_STORAGE_ROOT };
