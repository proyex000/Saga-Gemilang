import { z } from 'zod';

/**
 * Normalize Indonesian phone numbers strictly to +62 format.
 */
export function normalizeIndonesianPhone(raw: string): string {
  const cleaned = raw.replace(/[\s\-().]/g, '');
  if (!cleaned) {
    throw new Error('Nomor WhatsApp wajib diisi.');
  }
  let normalized = cleaned;
  if (normalized.startsWith('+62')) {
    normalized = normalized;
  } else if (normalized.startsWith('62')) {
    normalized = `+${normalized}`;
  } else if (normalized.startsWith('0')) {
    normalized = `+62${normalized.slice(1)}`;
  } else if (normalized.startsWith('8')) {
    normalized = `+62${normalized}`;
  } else {
    throw new Error('Gunakan nomor telepon/WhatsApp Indonesia yang valid (contoh: 0812-xxxx-xxxx).');
  }

  if (!/^\+628\d{7,12}$/.test(normalized) && !/^\+62\d{8,13}$/.test(normalized)) {
    throw new Error('Format nomor WhatsApp Indonesia tidak valid.');
  }
  return normalized;
}

const DISPOSABLE_EMAIL_DOMAINS = new Set([
  'mailinator.com',
  'tempmail.com',
  'temp-mail.org',
  '10minutemail.com',
  'guerrillamail.com',
  'yopmail.com',
  'trashmail.com',
  'sharklasers.com',
  'dispostable.com',
  'getnada.com',
  'fakeinbox.com',
  'throwawaymail.com',
  'maildrop.cc',
]);

export function isDisposableEmail(email: string): boolean {
  const parts = email.trim().toLowerCase().split('@');
  if (parts.length !== 2) return true;
  return DISPOSABLE_EMAIL_DOMAINS.has(parts[1]);
}

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB
export const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10MB

export interface FileValidationResult {
  valid: boolean;
  kind?: 'image' | 'pdf';
  detectedExt?: 'jpg' | 'png' | 'webp' | 'pdf';
  error?: string;
}

function startsWithBytes(buf: Uint8Array, signature: number[]): boolean {
  if (buf.length < signature.length) return false;
  for (let i = 0; i < signature.length; i += 1) {
    if (buf[i] !== signature[i]) return false;
  }
  return true;
}

/**
 * Strictly validate uploaded files by extension, MIME type, size, AND magic bytes.
 * Rejects SVG completely and rejects disguised/fake PDFs or images.
 */
export function validateUploadedFile(params: {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  bytes: Uint8Array;
  allowedKinds: Array<'image' | 'pdf'>;
}): FileValidationResult {
  const lowerName = params.fileName.trim().toLowerCase();
  const extMatch = lowerName.match(/\.([a-z0-9]+)$/);
  const ext = extMatch ? extMatch[1] : '';

  if (ext === 'svg' || ext === 'svgz' || params.mimeType.toLowerCase().includes('svg')) {
    return {
      valid: false,
      error: 'Berkas SVG tidak diizinkan demi keamanan. Gunakan PNG, JPG, WebP, atau PDF.',
    };
  }

  const textPreview = Buffer.from(params.bytes.slice(0, Math.min(256, params.bytes.length)))
    .toString('utf8')
    .toLowerCase();
  if (textPreview.includes('<svg') || textPreview.includes('<script')) {
    return {
      valid: false,
      error: 'Konten berkas tidak valid atau mengandung skrip yang ditolak.',
    };
  }

  const isJpeg = startsWithBytes(params.bytes, [0xff, 0xd8, 0xff]);
  const isPng = startsWithBytes(params.bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const isRiff = startsWithBytes(params.bytes, [0x52, 0x49, 0x46, 0x46]);
  const isWebpMarker =
    params.bytes.length >= 12 &&
    params.bytes[8] === 0x57 &&
    params.bytes[9] === 0x45 &&
    params.bytes[10] === 0x42 &&
    params.bytes[11] === 0x50;
  const isWebp = isRiff && isWebpMarker;
  const isPdf = startsWithBytes(params.bytes, [0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-

  if (params.allowedKinds.includes('pdf') && (ext === 'pdf' || params.mimeType === 'application/pdf')) {
    if (ext !== 'pdf' || params.mimeType !== 'application/pdf' || !isPdf) {
      return {
        valid: false,
        error: 'Berkas PDF tidak valid atau tidak sesuai dengan isi sebenarnya.',
      };
    }
    if (params.sizeBytes <= 0 || params.sizeBytes > MAX_PDF_BYTES) {
      return {
        valid: false,
        error: 'Ukuran berkas PDF maksimal 10 MB.',
      };
    }
    return { valid: true, kind: 'pdf', detectedExt: 'pdf' };
  }

  if (params.allowedKinds.includes('image')) {
    const allowedExtMap: Record<string, string> = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      webp: 'image/webp',
    };
    const expectedMime = allowedExtMap[ext];
    if (!expectedMime || params.mimeType.toLowerCase() !== expectedMime) {
      return {
        valid: false,
        error: 'Format gambar harus JPG, PNG, atau WebP yang sesuai.',
      };
    }
    if (
      (expectedMime === 'image/jpeg' && !isJpeg) ||
      (expectedMime === 'image/png' && !isPng) ||
      (expectedMime === 'image/webp' && !isWebp)
    ) {
      return {
        valid: false,
        error: 'Isi berkas gambar tidak cocok dengan ekstensi yang diunggah.',
      };
    }
    if (params.sizeBytes <= 0 || params.sizeBytes > MAX_IMAGE_BYTES) {
      return {
        valid: false,
        error: 'Ukuran berkas gambar maksimal 5 MB.',
      };
    }
    const detectedExt = ext === 'jpeg' ? 'jpg' : (ext as 'jpg' | 'png' | 'webp');
    return { valid: true, kind: 'image', detectedExt };
  }

  return {
    valid: false,
    error: 'Tipe berkas tidak didukung untuk unggahan ini.',
  };
}

export const checkoutInputSchema = z.object({
  addressId: z.string().min(1, 'Alamat pengiriman wajib dipilih.'),
  customerPoNumber: z.string().max(80).optional().nullable(),
  requestTaxInvoice: z.boolean().default(false),
  paymentOption: z.enum(['BANK_TRANSFER', 'REQUEST_CONFIRMATION', 'TEMPO']),
  notes: z.string().max(1000).optional().nullable(),
  idempotencyKey: z.string().min(16).max(120),
});

export const registerInputSchema = z.object({
  fullName: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter.').max(150),
  email: z.string().trim().email('Format email tidak valid.').max(191),
  password: z
    .string()
    .min(10, 'Kata sandi minimal 10 karakter.')
    .max(128)
    .regex(/[A-Za-z]/, 'Kata sandi harus memuat huruf.')
    .regex(/\d/, 'Kata sandi harus memuat angka.'),
  privacyAccepted: z.literal(true, {
    error: 'Anda wajib menyetujui Kebijakan Privasi.',
  }),
});

export const rfqInputSchema = z.object({
  contactName: z.string().trim().min(2, 'Nama kontak wajib diisi.').max(150),
  companyName: z.string().trim().min(2, 'Nama perusahaan/instansi wajib diisi.').max(191),
  whatsapp: z.string().trim().min(8, 'Nomor WhatsApp wajib diisi.').max(32),
  email: z.string().trim().email('Email tidak valid.').max(191),
  businessType: z
    .enum(['HOTEL', 'RESORT_VILLA', 'HOSPITAL', 'CLINIC', 'COMMERCIAL_LAUNDRY', 'OTHER'])
    .default('OTHER'),
  notes: z.string().max(2000).optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.string().optional().nullable(),
        itemName: z.string().trim().min(2, 'Nama item wajib diisi.').max(191),
        unit: z.string().max(50).optional().nullable(),
        quantity: z.number().int().positive('Jumlah harus lebih dari 0.'),
        notes: z.string().max(255).optional().nullable(),
      }),
    )
    .min(1, 'Tambahkan minimal 1 item permintaan penawaran.'),
});

export const inquiryInputSchema = z.object({
  name: z.string().trim().min(2, 'Nama wajib diisi.').max(150),
  companyName: z.string().max(191).optional().nullable(),
  email: z.string().trim().email('Email tidak valid.').max(191),
  whatsapp: z.string().trim().min(8, 'Nomor WhatsApp wajib diisi.').max(32),
  subject: z.string().trim().min(3, 'Subjek wajib diisi.').max(191),
  message: z.string().trim().min(10, 'Pesan minimal 10 karakter.').max(3000),
});

export const onboardingInputSchema = z.object({
  companyName: z.string().trim().min(2, 'Nama perusahaan/instansi wajib diisi.').max(191),
  businessType: z.enum([
    'HOTEL',
    'RESORT_VILLA',
    'HOSPITAL',
    'CLINIC',
    'COMMERCIAL_LAUNDRY',
    'OTHER',
  ]),
  picName: z.string().trim().min(2, 'Nama PIC wajib diisi.').max(150),
  picTitle: z.string().max(100).optional().nullable(),
  whatsapp: z.string().trim().min(8, 'Nomor WhatsApp aktif wajib diisi.').max(32),
  npwpNumber: z.string().max(40).optional().nullable(),
  nibNumber: z.string().max(40).optional().nullable(),
  shippingAddress: z.object({
    label: z.string().trim().min(2).max(100).default('Alamat Pengiriman Utama'),
    recipientName: z.string().trim().min(2).max(150),
    phone: z.string().trim().min(8).max(32),
    streetAddress: z.string().trim().min(8, 'Alamat pengiriman lengkap wajib diisi.').max(1000),
    city: z.string().trim().min(2).max(100),
    province: z.string().trim().min(2).max(100),
    postalCode: z.string().trim().min(5).max(20),
  }),
  sameAsShipping: z.boolean().default(true),
  billingAddress: z
    .object({
      label: z.string().trim().min(2).max(100).default('Alamat Penagihan'),
      recipientName: z.string().trim().min(2).max(150),
      phone: z.string().trim().min(8).max(32),
      streetAddress: z.string().trim().min(8).max(1000),
      city: z.string().trim().min(2).max(100),
      province: z.string().trim().min(2).max(100),
      postalCode: z.string().trim().min(5).max(20),
    })
    .optional()
    .nullable(),
});
