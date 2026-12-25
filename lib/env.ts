export class MissingSecretError extends Error {
  public readonly missingKeys: string[];
  public readonly statusCode = 503;

  constructor(missingKeys: string[], message?: string) {
    super(
      message ??
        'Layanan sedang dalam konfigurasi. Silakan hubungi tim kami melalui WhatsApp.',
    );
    this.name = 'MissingSecretError';
    this.missingKeys = missingKeys;
  }
}

export function getEnv(key: string): string | undefined {
  const val = process.env[key];
  if (!val || val.trim() === '') return undefined;
  return val.trim();
}

export function requireEnv(key: string): string {
  const val = getEnv(key);
  if (!val) {
    throw new MissingSecretError([key]);
  }
  return val;
}

export function getSessionSecret(): string {
  const secret = getEnv('SESSION_SECRET');
  if (!secret || secret.length < 32) {
    throw new MissingSecretError(
      ['SESSION_SECRET'],
      'Konfigurasi sesi server belum lengkap.',
    );
  }
  return secret;
}

export function isDatabaseConfigured(): boolean {
  const url = getEnv('DATABASE_URL');
  return Boolean(url && (url.startsWith('mysql://') || url.startsWith('mysqls://')));
}

export function isStorageConfigured(): boolean {
  return Boolean(
    getEnv('S3_ENDPOINT') &&
      getEnv('S3_ACCESS_KEY_ID') &&
      getEnv('S3_SECRET_ACCESS_KEY') &&
      getEnv('S3_PUBLIC_BUCKET') &&
      getEnv('S3_PUBLIC_BASE_URL'),
  );
}

export function getAppBaseUrl(): string {
  return (getEnv('NEXT_PUBLIC_APP_URL') ?? getEnv('APP_URL') ?? 'http://localhost:3000').replace(
    /\/$/,
    '',
  );
}

export function isProductionEnv(): boolean {
  return process.env.NODE_ENV === 'production';
}
