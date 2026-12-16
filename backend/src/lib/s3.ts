import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';
import sharp from 'sharp';

const region = process.env.AWS_REGION;
const bucket = process.env.AWS_S3_BUCKET;

const client = new S3Client({ region });

// Same setting used for the one-off conversion of the university photos already on S3.
const WEBP_OPTIONS = { quality: 85, effort: 4, smartSubsample: true } as const;
const CACHE_CONTROL = 'public, max-age=31536000, immutable';
const WEBP_CONVERTIBLE = new Set(['image/png', 'image/jpeg', 'image/jpg']);

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
}

export function sanitizeFolderSegment(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'unnamed';
}

async function putObject(key: string, body: Buffer, contentType: string, cacheControl?: string): Promise<string> {
  if (!bucket || !region) throw new Error('AWS_S3_BUCKET / AWS_REGION is not set');
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      ...(cacheControl ? { CacheControl: cacheControl } : {}),
    })
  );
  return `https://${bucket}.s3.${region}.amazonaws.com/${key}`;
}

// Saves the file as uploaded — used for documents and proof files (passports,
// transcripts, PDFs), which must stay exactly as the person provided them.
export async function uploadImageToS3(
  buffer: Buffer,
  originalName: string,
  contentType: string,
  folder: string
): Promise<string> {
  const key = `${folder}/${randomUUID()}-${sanitizeFilename(originalName)}`;
  return putObject(key, buffer, contentType);
}

// For university photos (logo, cover, gallery, etc.): saves the original (kept,
// unchanged) and, for PNG/JPEG, also a smaller WebP copy next to it with the
// same name — matching how the university photos already on S3 are stored.
// Returns the WebP link to show, or the original link if no copy could be made.
export async function uploadPhotoToS3(
  buffer: Buffer,
  originalName: string,
  contentType: string,
  folder: string
): Promise<string> {
  const name = `${randomUUID()}-${sanitizeFilename(originalName)}`;
  const key = `${folder}/${name}`;
  const originalUrl = await putObject(key, buffer, contentType);
  if (!WEBP_CONVERTIBLE.has(contentType)) return originalUrl;

  try {
    const webp = await sharp(buffer).webp(WEBP_OPTIONS).toBuffer();
    const webpKey = key.replace(/\.[^./]+$/, '') + '.webp';
    return await putObject(webpKey, webp, 'image/webp', CACHE_CONTROL);
  } catch (err) {
    console.error(`WebP copy failed for ${key}: ${err instanceof Error ? err.message : err}`);
    return originalUrl;
  }
}
