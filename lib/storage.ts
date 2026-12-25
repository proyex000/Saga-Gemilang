import crypto from 'node:crypto';
import sharp from 'sharp';
import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getEnv, isStorageConfigured, MissingSecretError, requireEnv } from './env';
import { validateUploadedFile } from './domain/validation';

let cachedClient: S3Client | null = null;

function getS3Client(): S3Client {
  if (!isStorageConfigured()) {
    throw new MissingSecretError(
      ['S3_ENDPOINT', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY', 'S3_PUBLIC_BUCKET', 'S3_PUBLIC_BASE_URL'],
      'Penyimpanan foto belum dikonfigurasi. Lengkapi pengaturan penyimpanan sebelum mengunggah foto barang.',
    );
  }
  if (!cachedClient) {
    cachedClient = new S3Client({
      endpoint: requireEnv('S3_ENDPOINT'),
      region: getEnv('S3_REGION') ?? 'auto',
      forcePathStyle: getEnv('S3_FORCE_PATH_STYLE') === 'true',
      credentials: {
        accessKeyId: requireEnv('S3_ACCESS_KEY_ID'),
        secretAccessKey: requireEnv('S3_SECRET_ACCESS_KEY'),
      },
    });
  }
  return cachedClient;
}

export async function uploadPublicProductImage(params: {
  fileName: string;
  mimeType: string;
  bytes: Uint8Array;
}): Promise<{ storageKey: string; publicUrl: string; sizeBytes: number }> {
  const check = validateUploadedFile({
    fileName: params.fileName,
    mimeType: params.mimeType,
    sizeBytes: params.bytes.byteLength,
    bytes: params.bytes,
    allowedKinds: ['image'],
  });
  if (!check.valid) {
    throw new Error(check.error ?? 'Foto tidak valid.');
  }

  const client = getS3Client();
  const bucket = requireEnv('S3_PUBLIC_BUCKET');
  const baseUrl = requireEnv('S3_PUBLIC_BASE_URL').replace(/\/$/, '');

  // Re-encode strictly to WebP and strip all EXIF/metadata
  const webpBuffer = await sharp(Buffer.from(params.bytes))
    .rotate()
    .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 84 })
    .toBuffer();

  const storageKey = `products/${crypto.randomUUID()}.webp`;

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: storageKey,
      Body: webpBuffer,
      ContentType: 'image/webp',
      CacheControl: 'public, max-age=31536000, immutable',
    }),
  );

  return {
    storageKey,
    publicUrl: `${baseUrl}/${storageKey}`,
    sizeBytes: webpBuffer.byteLength,
  };
}

export async function deletePublicProductImage(storageKey: string): Promise<void> {
  if (!storageKey || !isStorageConfigured()) return;
  try {
    const client = getS3Client();
    const bucket = requireEnv('S3_PUBLIC_BUCKET');
    await client.send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: storageKey,
      }),
    );
  } catch (err) {
    console.error('[storage] failed deleting object:', err instanceof Error ? err.name : 'error');
  }
}
