import { z } from 'zod';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export interface FileValidationInput {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  bytes: Uint8Array;
  allowedKinds: Array<'image'>;
}

export interface FileValidationResult {
  valid: boolean;
  kind?: 'image';
  error?: string;
}

function getExtension(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  if (idx === -1) return '';
  return fileName.slice(idx + 1).toLowerCase();
}

function isJpeg(bytes: Uint8Array): boolean {
  return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

function isPng(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  );
}

function isWebp(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  );
}

function looksLikeSvg(bytes: Uint8Array): boolean {
  const sample = Buffer.from(bytes.subarray(0, 256)).toString('utf8').toLowerCase();
  return sample.includes('<svg') || sample.includes('<!doctype svg');
}

export function validateUploadedFile(input: FileValidationInput): FileValidationResult {
  const ext = getExtension(input.fileName);
  const mime = input.mimeType.toLowerCase().trim();

  if (ext === 'svg' || mime === 'image/svg+xml' || looksLikeSvg(input.bytes)) {
    return {
      valid: false,
      error: 'Berkas SVG tidak diizinkan. Unggah foto JPG, PNG, atau WebP.',
    };
  }

  if (input.sizeBytes <= 0) {
    return { valid: false, error: 'Berkas foto kosong.' };
  }

  if (input.sizeBytes > MAX_IMAGE_BYTES) {
    return { valid: false, error: 'Ukuran foto maksimal 5 MB.' };
  }

  const allowedExts = ['jpg', 'jpeg', 'png', 'webp'];
  const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];

  if (!allowedExts.includes(ext) || !allowedMimes.includes(mime)) {
    return { valid: false, error: 'Format foto harus JPG, PNG, atau WebP.' };
  }

  const magicValid =
    ((ext === 'jpg' || ext === 'jpeg') && isJpeg(input.bytes)) ||
    (ext === 'png' && isPng(input.bytes)) ||
    (ext === 'webp' && isWebp(input.bytes));

  if (!magicValid) {
    return {
      valid: false,
      error: 'Isi berkas tidak sesuai dengan format foto JPG, PNG, atau WebP.',
    };
  }

  return { valid: true, kind: 'image' };
}

export function slugifyProductName(name: string): string {
  const base = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
  return base || 'produk';
}

export const workerLoginSchema = z.object({
  email: z.string().trim().email('Format email tidak valid.').max(191),
  password: z.string().min(1, 'Kata sandi wajib diisi.').max(128),
});

export const productInputSchema = z.object({
  name: z.string().trim().min(2, 'Nama barang minimal 2 karakter.').max(191),
  categorySlug: z.string().trim().min(2, 'Kategori wajib dipilih.').max(80),
  unit: z.string().trim().min(1, 'Satuan wajib diisi.').max(60),
  price: z
    .string()
    .trim()
    .transform((v) => v.replace(/[^\d.,]/g, '').replace(/\./g, '').replace(',', '.'))
    .refine((v) => /^\d+(\.\d{1,2})?$/.test(v) && Number(v) > 0, {
      message: 'Harga barang harus lebih dari Rp 0.',
    }),
  description: z.string().trim().max(3000).optional().nullable(),
  isActive: z.boolean().optional().default(true),
});

export const productUpdateSchema = productInputSchema.partial();
