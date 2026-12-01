import crypto from "crypto";
import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_MEDIA_FOLDERS = new Set([
  "branding",
  "projects",
  "studio",
  "materials",
  "general",
]);

let cachedClient: S3Client | null = null;

function getR2Client(): S3Client {
  if (cachedClient) return cachedClient;
  const endpoint = process.env.R2_ENDPOINT;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!endpoint || !accessKeyId || !secretAccessKey) {
    throw new Error("Cloudflare R2 environment variables are not configured.");
  }

  cachedClient = new S3Client({
    region: "auto",
    endpoint,
    credentials: { accessKeyId, secretAccessKey },
  });
  return cachedClient;
}

function detectImageType(buf: Buffer): { ext: string; mime: string } | null {
  if (buf.length < 12) return null;

  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { ext: "png", mime: "image/png" };
  }

  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }

  if (
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  ) {
    return { ext: "webp", mime: "image/webp" };
  }

  return null;
}

export async function validateAndHashImage(file: File): Promise<{
  buffer: Buffer;
  ext: string;
  mime: string;
  sha256: string;
  size: number;
  originalName: string;
}> {
  if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
    throw new Error("File must be between 1 byte and 10 MB.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detected = detectImageType(buffer);
  if (!detected) {
    throw new Error("Only valid PNG, JPEG, or WebP images are allowed.");
  }

  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  const originalName = (file.name || `image.${detected.ext}`)
    .replace(/[^\w.\-\u0600-\u06FF ]+/g, "_")
    .slice(0, 255);

  return {
    buffer,
    ext: detected.ext,
    mime: detected.mime,
    sha256,
    size: buffer.length,
    originalName,
  };
}

export async function putValidatedImageToR2(input: {
  buffer: Buffer;
  ext: string;
  mime: string;
  folder?: string;
}): Promise<{ url: string; key: string }> {
  const safeFolder =
    input.folder && ALLOWED_MEDIA_FOLDERS.has(input.folder) ? input.folder : "general";

  const bucket = process.env.R2_BUCKET_NAME;
  const publicBase = (process.env.NEXT_PUBLIC_R2_PUBLIC_URL || "").replace(/\/$/, "");
  if (!bucket || !publicBase) {
    throw new Error("R2_BUCKET_NAME or NEXT_PUBLIC_R2_PUBLIC_URL is missing.");
  }

  const key = `modern-pillar/${safeFolder}/${crypto.randomUUID()}.${input.ext}`;

  await getR2Client().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: input.buffer,
      ContentType: input.mime,
      CacheControl: "public, max-age=31536000, immutable",
    })
  );

  return {
    url: `${publicBase}/${key}`,
    key,
  };
}

export async function deleteFromR2(key: string): Promise<void> {
  if (!key || !key.startsWith("modern-pillar/")) return;
  const bucket = process.env.R2_BUCKET_NAME;
  if (!bucket) return;
  await getR2Client().send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    })
  );
}
