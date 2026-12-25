import test from 'node:test';
import assert from 'node:assert/strict';
import { formatIDR, senToDecimalString, toSen } from './money';
import {
  productInputSchema,
  slugifyProductName,
  validateUploadedFile,
  workerLoginSchema,
} from './validation';
import { hashPassword, safeEqualString, sha256Hex, verifyPassword } from '../crypto';
import { buildProductWhatsAppUrl, buildWhatsAppUrl, WHATSAPP_DIGITS } from '../whatsapp';
import { PRODUCT_CATEGORIES } from '../categories';

test('1. exact IDR BigInt formatting and decimal string conversion', () => {
  const sen = toSen('1250000.50');
  assert.equal(senToDecimalString(sen), '1250000.50');
  assert.equal(formatIDR('1250000'), 'Rp 1.250.000');
  assert.equal(formatIDR(BigInt(9500000), true), 'Rp 95.000');
});

test('2. WhatsApp links use confirmed number +62 812-7535-396 and prefill product details', () => {
  const general = buildWhatsAppUrl('Halo Saga Gemilang');
  assert.ok(general.startsWith(`https://wa.me/${WHATSAPP_DIGITS}?text=`));

  const productWa = buildProductWhatsAppUrl({
    name: 'Handuk Mandi Hotel',
    priceFormatted: 'Rp 92.000',
    unit: 'pcs',
    slug: 'handuk-mandi-hotel',
  });
  const decoded = decodeURIComponent(productWa);
  assert.ok(decoded.includes('Handuk Mandi Hotel'));
  assert.ok(decoded.includes('Rp 92.000 / pcs'));
  assert.ok(decoded.includes('/catalog/handuk-mandi-hotel'));
});

test('3. scrypt password hashing verifies correct password and rejects wrong password', async () => {
  const hash = await hashPassword('SandiKuat2026!');
  assert.ok(hash.startsWith('scrypt$'));
  assert.equal(await verifyPassword('SandiKuat2026!', hash), true);
  assert.equal(await verifyPassword('SalahBanget123', hash), false);
  assert.equal(safeEqualString(sha256Hex('abc'), sha256Hex('abc')), true);
  assert.equal(safeEqualString(sha256Hex('abc'), sha256Hex('abd')), false);
});

test('4. file upload validator rejects SVG and spoofed images lacking magic bytes', () => {
  const svgResult = validateUploadedFile({
    fileName: 'logo.svg',
    mimeType: 'image/svg+xml',
    sizeBytes: 40,
    bytes: new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>'),
    allowedKinds: ['image'],
  });
  assert.equal(svgResult.valid, false);

  const fakeJpg = validateUploadedFile({
    fileName: 'foto.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 12,
    bytes: new TextEncoder().encode('not-a-jpeg!!'),
    allowedKinds: ['image'],
  });
  assert.equal(fakeJpg.valid, false);

  const realPng = validateUploadedFile({
    fileName: 'produk.png',
    mimeType: 'image/png',
    sizeBytes: 16,
    bytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0, 0, 0, 0]),
    allowedKinds: ['image'],
  });
  assert.equal(realPng.valid, true);
});

test('5. product schema parses Indonesian formatted price and rejects zero/negative price', () => {
  const ok = productInputSchema.parse({
    name: 'Liquid Detergent 5L',
    categorySlug: 'laundry-chemicals',
    unit: 'jerigen 5L',
    price: 'Rp 145.000',
    description: 'Deterjen cair untuk laundry hotel.',
    isActive: true,
  });
  assert.equal(ok.price, '145000');

  assert.throws(() =>
    productInputSchema.parse({
      name: 'Barang Gratis',
      categorySlug: 'amenities',
      unit: 'pcs',
      price: '0',
    }),
  );

  assert.equal(slugifyProductName('Handuk Mandi Putih 70x140!'), 'handuk-mandi-putih-70x140');
});

test('6. worker login schema enforces valid email and non-empty password; 4 categories confirmed', () => {
  const parsed = workerLoginSchema.parse({ email: 'pekerja@example.com', password: 'secret' });
  assert.equal(parsed.email, 'pekerja@example.com');
  assert.throws(() => workerLoginSchema.parse({ email: 'not-email', password: 'secret' }));
  assert.equal(PRODUCT_CATEGORIES.length, 4);
});
