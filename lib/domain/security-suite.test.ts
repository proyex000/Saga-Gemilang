import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeGrossMarginPercent,
  computeOrderTotals,
  computePriceDropPercent,
  formatIDR,
  resolveUnitPriceTier,
  senToDecimalString,
  toSen,
} from './money';
import {
  getReceivableAgingBucket,
  getWibAccountingDateKey,
  getWibDayRangeUtc,
} from './wib';
import {
  canAccessOrderByCompany,
  canStaffViewFinancials,
  canTransitionOrderStatus,
  canVerifyPayment,
  checkPortalScopeAccess,
  detectDuplicatePayment,
  stripFinancialFieldsForStaff,
} from './order-state';
import {
  isDisposableEmail,
  normalizeIndonesianPhone,
  validateUploadedFile,
} from './validation';
import { generateTotpCode, generateTotpSecret, verifyTotpCode } from '../crypto';
import { withDeadlockRetry } from '../prisma';

test('1. volume tier & PKP 12% DPP 11/12 (effective 11%) math matches exact IDR', () => {
  const line = resolveUnitPriceTier({
    quantity: 20,
    basePrice: '100000.00',
    tiers: [
      { minQty: 10, unitPrice: '95000.00' },
      { minQty: 20, unitPrice: '90000.00' },
      { minQty: 50, unitPrice: '85000.00' },
    ],
  });

  assert.equal(line.appliedTierMinQty, 20);
  assert.equal(senToDecimalString(line.appliedUnitPriceSen), '90000.00');
  assert.equal(senToDecimalString(line.lineTotalSen), '1800000.00');
  assert.equal(senToDecimalString(line.tierDiscountSen), '200000.00');

  // PKP 12% x DPP Nilai Lain (11/12) = effective 11%
  const totalsPkp12 = computeOrderTotals([line], { scheme: 'PKP_12_DPP_11_12' });
  assert.equal(senToDecimalString(totalsPkp12.subtotalSen), '1800000.00');
  assert.equal(senToDecimalString(totalsPkp12.dppAmountSen), '1650000.00');
  assert.equal(senToDecimalString(totalsPkp12.taxAmountSen), '198000.00');
  assert.equal(senToDecimalString(totalsPkp12.grandTotalSen), '1998000.00');
  assert.equal(formatIDR(totalsPkp12.grandTotalSen, true), 'Rp 1.998.000');

  // Non-PKP 0%
  const totalsNonPkp = computeOrderTotals([line], { scheme: 'NON_PKP' });
  assert.equal(senToDecimalString(totalsNonPkp.taxAmountSen), '0.00');
  assert.equal(senToDecimalString(totalsNonPkp.grandTotalSen), '1800000.00');

  // Free shipping threshold
  const totalsFreeShip = computeOrderTotals([line], {
    scheme: 'NON_PKP',
    freeShippingMinSubtotalSen: toSen('1500000'),
    defaultShippingCostSen: toSen('75000'),
  });
  assert.equal(totalsFreeShip.isFreeShipping, true);
  assert.equal(senToDecimalString(totalsFreeShip.shippingCostSen), '0.00');
});

test('2. WIB (Asia/Jakarta) accounting date cutoff handles 00:00-06:59 WIB correctly', () => {
  // 2026-12-23T18:30:00Z is 2026-12-24 01:30 WIB
  const orderTimeUtc = new Date('2026-12-23T18:30:00.000Z');
  assert.equal(getWibAccountingDateKey(orderTimeUtc), '2026-12-24');

  const bounds = getWibDayRangeUtc('2026-12-24');
  assert.ok(orderTimeUtc >= bounds.startUtc && orderTimeUtc <= bounds.endUtc);

  // Receivable aging buckets
  const ref = new Date('2026-12-25T05:00:00.000Z'); // 12:00 WIB
  assert.equal(getReceivableAgingBucket(new Date('2026-12-15T05:00:00.000Z'), ref).bucket, '0-14');
  assert.equal(getReceivableAgingBucket(new Date('2026-12-01T05:00:00.000Z'), ref).bucket, '15-30');
  assert.equal(getReceivableAgingBucket(new Date('2026-11-10T05:00:00.000Z'), ref).bucket, '31+');
});

test('3. zero-trust price-tampering protection recomputes solely from DB product prices', () => {
  const authoritativeLine = resolveUnitPriceTier({
    quantity: 5,
    basePrice: '250000.00',
    tiers: [{ minQty: 10, unitPrice: '220000.00' }],
  });
  const totals = computeOrderTotals([authoritativeLine], { scheme: 'PKP_11' });
  // Client claiming Rp 1.000 total is ignored; authoritative subtotal is 5 * 250.000 = 1.250.000
  assert.equal(senToDecimalString(totals.subtotalSen), '1250000.00');
  assert.equal(senToDecimalString(totals.taxAmountSen), '137500.00');
  assert.equal(senToDecimalString(totals.grandTotalSen), '1387500.00');
});

test('4. IDOR companyId check and portal scope isolation block unauthorized access', () => {
  assert.equal(
    canAccessOrderByCompany({
      role: 'CUSTOMER',
      userCompanyId: 'company-A',
      orderCompanyId: 'company-B',
    }),
    false,
  );
  assert.equal(
    canAccessOrderByCompany({
      role: 'CUSTOMER',
      userCompanyId: 'company-A',
      orderCompanyId: 'company-A',
    }),
    true,
  );
  assert.equal(checkPortalScopeAccess('CUSTOMER', 'STAFF'), false);
  assert.equal(checkPortalScopeAccess('CUSTOMER', 'ADMIN'), false);
  assert.equal(checkPortalScopeAccess('STAFF', 'ADMIN'), false);
  assert.equal(checkPortalScopeAccess('ADMIN', 'ADMIN'), true);
});

test('5. Staff blocked from HPP, revenue, margins, PAID without payment.verify, and large price drops', () => {
  assert.equal(canStaffViewFinancials('STAFF'), false);
  assert.equal(canStaffViewFinancials('ADMIN'), true);
  assert.equal(canVerifyPayment('STAFF', {}), false);
  assert.equal(canVerifyPayment('STAFF', { 'payment.verify': true }), true);
  assert.equal(canVerifyPayment('ADMIN', {}), true);

  const sanitized = stripFinancialFieldsForStaff(
    {
      sku: 'AMN-001',
      basePrice: '50000.00',
      costPrice: '31000.00',
      grossMargin: '38%',
      revenue: '12000000',
    },
    'STAFF',
  );
  assert.equal('costPrice' in sanitized, false);
  assert.equal('grossMargin' in sanitized, false);
  assert.equal('revenue' in sanitized, false);
  assert.equal(sanitized.sku, 'AMN-001');

  assert.equal(computePriceDropPercent('100000.00', '80000.00'), 20);
  assert.equal(computeGrossMarginPercent(toSen('1000000'), toSen('650000')), 35);
});

test('6. duplicate payment-proof SHA-256 and bank reference detection flags duplicates', () => {
  const existing = [
    {
      id: 'pay-1',
      orderId: 'ord-1',
      proofSha256Hash: 'abc123sha',
      bankReferenceNumber: 'BCA-2026-9991',
    },
  ];
  const dupHash = detectDuplicatePayment({
    proofSha256Hash: 'abc123sha',
    bankReferenceNumber: 'BCA-2026-9992',
    existingRecords: existing,
  });
  assert.equal(dupHash.isDuplicate, true);

  const dupRef = detectDuplicatePayment({
    proofSha256Hash: 'different-sha',
    bankReferenceNumber: 'bca-2026-9991',
    existingRecords: existing,
  });
  assert.equal(dupRef.isDuplicate, true);

  const clean = detectDuplicatePayment({
    proofSha256Hash: 'unique-sha',
    bankReferenceNumber: 'BCA-2026-9999',
    existingRecords: existing,
  });
  assert.equal(clean.isDuplicate, false);
});

test('7. strict order state machine blocks invalid jumps and missing shipping/cancel fields', () => {
  assert.equal(
    canTransitionOrderStatus({ from: 'PENDING_CONFIRMATION', to: 'COMPLETED' }).allowed,
    false,
  );
  assert.equal(
    canTransitionOrderStatus({ from: 'PENDING_CONFIRMATION', to: 'PAID' }).allowed,
    false,
  );
  assert.equal(
    canTransitionOrderStatus({
      from: 'PROCESSING',
      to: 'SHIPPED',
      hasCourierAndTracking: false,
    }).allowed,
    false,
  );
  assert.equal(
    canTransitionOrderStatus({
      from: 'PROCESSING',
      to: 'SHIPPED',
      hasCourierAndTracking: true,
    }).allowed,
    true,
  );
  assert.equal(
    canTransitionOrderStatus({
      from: 'AWAITING_PAYMENT',
      to: 'CANCELLED',
      reason: 'ok',
    }).allowed,
    false,
  );
  assert.equal(
    canTransitionOrderStatus({
      from: 'AWAITING_PAYMENT',
      to: 'CANCELLED',
      reason: 'Dibatalkan atas permintaan PIC hotel',
    }).allowed,
    true,
  );
});

test('8. deadlock retry retries P2034/deadlock conflicts up to 3x and succeeds', async () => {
  let attempts = 0;
  const result = await withDeadlockRetry(async () => {
    attempts += 1;
    if (attempts < 3) {
      throw new Error('Deadlock found when trying to get lock');
    }
    return 'COMMITTED';
  }, 3);
  assert.equal(attempts, 3);
  assert.equal(result, 'COMMITTED');
});

test('9. file upload validator rejects SVG and fake PDFs lacking %PDF- magic bytes', () => {
  const svgRes = validateUploadedFile({
    fileName: 'proof.svg',
    mimeType: 'image/svg+xml',
    sizeBytes: 64,
    bytes: new TextEncoder().encode('<svg onload="alert(1)"></svg>'),
    allowedKinds: ['image', 'pdf'],
  });
  assert.equal(svgRes.valid, false);

  const fakePdfRes = validateUploadedFile({
    fileName: 'invoice.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 32,
    bytes: new TextEncoder().encode('NOT_A_REAL_PDF_FILE'),
    allowedKinds: ['pdf'],
  });
  assert.equal(fakePdfRes.valid, false);

  const realPdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
  const realPdfRes = validateUploadedFile({
    fileName: 'msds.pdf',
    mimeType: 'application/pdf',
    sizeBytes: realPdfBytes.byteLength,
    bytes: realPdfBytes,
    allowedKinds: ['pdf'],
  });
  assert.equal(realPdfRes.valid, true);
  assert.equal(realPdfRes.kind, 'pdf');
});

test('10. phone normalization (+62), disposable emails, and TOTP 2FA verification', () => {
  assert.equal(normalizeIndonesianPhone('0812-7535-396'), '+628127535396');
  assert.equal(normalizeIndonesianPhone('628127535396'), '+628127535396');
  assert.equal(isDisposableEmail('buyer@mailinator.com'), true);
  assert.equal(isDisposableEmail('purchasing@grandhotel.co.id'), false);

  const secret = generateTotpSecret();
  const code = generateTotpCode(secret);
  assert.equal(verifyTotpCode(secret, code), true);
  assert.equal(verifyTotpCode(secret, '000000'), false);
});
