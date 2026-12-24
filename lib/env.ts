export class MissingSecretError extends Error {
  public readonly missingKeys: string[];
  public readonly statusCode = 503;

  constructor(missingKeys: string[], message?: string) {
    super(
      message ??
        'Layanan sedang dalam konfigurasi oleh administrator. Silakan hubungi tim kami melalui WhatsApp.',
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
      'Konfigurasi sesi server belum lengkap. Hubungi administrator.',
    );
  }
  return secret;
}

export function getEncryptionKey(): Buffer {
  const raw = getEnv('ENCRYPTION_KEY');
  if (!raw) {
    throw new MissingSecretError(
      ['ENCRYPTION_KEY'],
      'Konfigurasi enkripsi server belum lengkap. Hubungi administrator.',
    );
  }
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, 'hex');
  }
  const b64 = Buffer.from(raw, 'base64');
  if (b64.length === 32) {
    return b64;
  }
  throw new MissingSecretError(
    ['ENCRYPTION_KEY'],
    'Format kunci enkripsi server tidak valid.',
  );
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
      getEnv('S3_PRIVATE_BUCKET'),
  );
}

export function isEmailConfigured(): boolean {
  const provider = (getEnv('EMAIL_PROVIDER') ?? 'resend').toLowerCase();
  const from = getEnv('EMAIL_FROM');
  if (!from) return false;
  if (provider === 'smtp') {
    return Boolean(getEnv('SMTP_HOST') && getEnv('SMTP_USER') && getEnv('SMTP_PASS'));
  }
  return Boolean(getEnv('EMAIL_API_KEY'));
}

export function getAdminIpAllowlist(): string[] {
  const raw = getEnv('ADMIN_IP_ALLOWLIST');
  if (!raw) return [];
  return raw
    .split(',')
    .map((ip) => ip.trim())
    .filter(Boolean);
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
