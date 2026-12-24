import crypto from 'node:crypto';
import sharp from 'sharp';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { getEnv, isStorageConfigured, MissingSecretError, requireEnv } from './env';
import { validateUploadedFile } from './domain/validation';
import { sha256Hex } from './crypto';

let cachedClient: S3Client | null = null;

function getS3Client(): S3Client {
  if (!isStorageConfigured()) {
    throw new MissingSecretError(
      ['S3_ENDPOINT', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY', 'S3_PUBLIC_BUCKET', 'S3_PRIVATE_BUCKET'],
      'Penyimpanan berkas belum dikonfigurasi. Unggahan dinonaktifkan sementara.',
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
  folder?: string;
}): Promise<{ storageKey: string; publicUrl: string; sha256: string; sizeBytes: number }> {
  const check = validateUploadedFile({
    fileName: params.fileName,
    mimeType: params.mimeType,
    sizeBytes: params.bytes.byteLength,
    bytes: params.bytes,
    allowedKinds: ['image'],
  });
  if (!check.valid) {
    throw new Error(check.error ?? 'Gambar tidak valid.');
  }

  const client = getS3Client();
  const bucket = requireEnv('S3_PUBLIC_BUCKET');
  const baseUrl = (getEnv('S3_PUBLIC_BASE_URL') ?? '').replace(/\/$/, '');

  // Re-encode strictly to WebP and strip all EXIF/metadata
  const webpBuffer = await sharp(Buffer.from(params.bytes))
    .rotate()
    .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 84 })
    .toBuffer();

  const prefix = (params.folder ?? 'products').replace(/[^a-z0-9\-_]/gi, '');
  const storageKey = `${prefix}/${crypto.randomUUID()}.webp`;
  const sha256 = sha256Hex(webpBuffer);

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: storageKey,
      Body: webpBuffer,
      ContentType: 'image/webp',
      CacheControl: 'public, max-age=31536000, immutable',
    }),
  );

  const publicUrl = baseUrl ? `${baseUrl}/${storageKey}` : storageKey;
  return { storageKey, publicUrl, sha256, sizeBytes: webpBuffer.byteLength };
}

export async function uploadPrivateDocument(params: {
  fileName: string;
  mimeType: string;
  bytes: Uint8Array;
  folder: 'payments' | 'company-docs' | 'claims' | 'tax-invoices' | 'product-docs';
  allowedKinds: Array<'image' | 'pdf'>;
}): Promise<{ storageKey: string; sha256: string; sizeBytes: number; contentType: string }> {
  const check = validateUploadedFile({
    fileName: params.fileName,
    mimeType: params.mimeType,
    sizeBytes: params.bytes.byteLength,
    bytes: params.bytes,
    allowedKinds: params.allowedKinds,
  });
  if (!check.valid || !check.kind) {
    throw new Error(check.error ?? 'Berkas tidak valid.');
  }

  const client = getS3Client();
  const bucket = requireEnv('S3_PRIVATE_BUCKET');

  let finalBuffer: Buffer;
  let contentType: string;
  let ext: string;

  if (check.kind === 'image') {
    finalBuffer = await sharp(Buffer.from(params.bytes))
      .rotate()
      .resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer();
    contentType = 'image/webp';
    ext = 'webp';
  } else {
    finalBuffer = Buffer.from(params.bytes);
    contentType = 'application/pdf';
    ext = 'pdf';
  }

  // Hash original uploaded bytes so duplicate proof uploads are detected even before re-encoding
  const originalSha256 = sha256Hex(params.bytes);
  const storageKey = `${params.folder}/${crypto.randomUUID()}.${ext}`;

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: storageKey,
      Body: finalBuffer,
      ContentType: contentType,
      ContentDisposition: 'attachment',
    }),
  );

  return {
    storageKey,
    sha256: originalSha256,
    sizeBytes: finalBuffer.byteLength,
    contentType,
  };
}

export async function getPrivateSignedDownloadUrl(params: {
  storageKey: string;
  downloadFileName: string;
  expiresInSeconds?: number;
}): Promise<string> {
  const client = getS3Client();
  const bucket = requireEnv('S3_PRIVATE_BUCKET');
  const safeName = params.downloadFileName.replace(/[^a-zA-Z0-9._\-]/g, '_').slice(0, 120);

  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: params.storageKey,
    ResponseContentDisposition: `attachment; filename="${safeName}"`,
  });

  return getSignedUrl(client, command, {
    expiresIn: Math.min(Math.max(params.expiresInSeconds ?? 180, 30), 600),
  });
}
