export type TaxSchemeCode = 'PKP_12_DPP_11_12' | 'PKP_11' | 'NON_PKP';

export interface PriceTierInput {
  minQty: number;
  unitPrice: string | number;
}

export interface LineCalculationInput {
  quantity: number;
  basePrice: string | number;
  tiers: PriceTierInput[];
}

export interface LineCalculationResult {
  quantity: number;
  baseUnitPriceSen: bigint;
  appliedUnitPriceSen: bigint;
  baseLineTotalSen: bigint;
  lineTotalSen: bigint;
  tierDiscountSen: bigint;
  appliedTierMinQty: number | null;
}

export interface TaxConfig {
  scheme: TaxSchemeCode;
  freeShippingMinSubtotalSen?: bigint | null;
  defaultShippingCostSen?: bigint | null;
}

export interface OrderTotalsResult {
  subtotalSen: bigint;
  baseSubtotalSen: bigint;
  tierDiscountTotalSen: bigint;
  dppAmountSen: bigint;
  taxRatePercent: string;
  taxAmountSen: bigint;
  shippingCostSen: bigint;
  grandTotalSen: bigint;
  isFreeShipping: boolean;
}

/**
 * Parse a decimal string or number strictly into integer sen (1/100 IDR) using BigInt
 * to avoid IEEE 754 floating-point rounding drift.
 */
export function toSen(value: string | number | bigint): bigint {
  if (typeof value === 'bigint') {
    return value * BigInt(100);
  }
  const str = typeof value === 'number' ? value.toFixed(2) : value.trim();
  if (!/^-?\d+(\.\d{1,2})?$/.test(str)) {
    throw new Error(`Nilai nominal tidak valid: ${str}`);
  }
  const negative = str.startsWith('-');
  const unsigned = negative ? str.slice(1) : str;
  const [whole, frac = ''] = unsigned.split('.');
  const fracPadded = (frac + '00').slice(0, 2);
  const result = BigInt(whole) * BigInt(100) + BigInt(fracPadded);
  return negative ? -result : result;
}

/**
 * Format integer sen back into DECIMAL(18, 2) string for Prisma/MySQL persistence.
 */
export function senToDecimalString(sen: bigint): string {
  const negative = sen < BigInt(0);
  const abs = negative ? -sen : sen;
  const whole = abs / BigInt(100);
  const frac = abs % BigInt(100);
  return `${negative ? '-' : ''}${whole.toString()}.${frac.toString().padStart(2, '0')}`;
}

/**
 * Format integer sen or decimal string into Rupiah display: Rp 1.250.000
 */
export function formatIDR(value: string | number | bigint, isSen = false): string {
  const sen = isSen && typeof value === 'bigint' ? value : toSen(value);
  const negative = sen < BigInt(0);
  const abs = negative ? -sen : sen;
  const whole = abs / BigInt(100);
  const grouped = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${negative ? '-' : ''}Rp ${grouped}`;
}

/**
 * Divide numerator / denominator with HALF_UP rounding on positive BigInts.
 */
export function divRoundHalfUp(numerator: bigint, denominator: bigint): bigint {
  if (denominator <= BigInt(0)) {
    throw new Error('Penyebut harus lebih besar dari nol');
  }
  if (numerator < BigInt(0)) {
    return -divRoundHalfUp(-numerator, denominator);
  }
  const quotient = numerator / denominator;
  const remainder = numerator % denominator;
  return remainder * BigInt(2) >= denominator ? quotient + BigInt(1) : quotient;
}

/**
 * Round sen to nearest full Rupiah (multiples of 100 sen) for Indonesian tax invoices.
 */
export function roundToFullRupiahSen(sen: bigint): bigint {
  return divRoundHalfUp(sen, BigInt(100)) * BigInt(100);
}

export function resolveUnitPriceTier(input: LineCalculationInput): LineCalculationResult {
  if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
    throw new Error('Jumlah pesanan harus berupa bilangan bulat positif');
  }
  const baseUnitPriceSen = toSen(input.basePrice);
  const eligibleTiers = [...input.tiers]
    .filter((tier) => tier.minQty <= input.quantity)
    .sort((a, b) => b.minQty - a.minQty);

  const bestTier = eligibleTiers[0];
  const appliedUnitPriceSen = bestTier ? toSen(bestTier.unitPrice) : baseUnitPriceSen;

  const qtyBig = BigInt(input.quantity);
  const baseLineTotalSen = baseUnitPriceSen * qtyBig;
  const lineTotalSen = appliedUnitPriceSen * qtyBig;
  const tierDiscountSen = baseLineTotalSen > lineTotalSen ? baseLineTotalSen - lineTotalSen : BigInt(0);

  return {
    quantity: input.quantity,
    baseUnitPriceSen,
    appliedUnitPriceSen,
    baseLineTotalSen,
    lineTotalSen,
    tierDiscountSen,
    appliedTierMinQty: bestTier ? bestTier.minQty : null,
  };
}

/**
 * Compute Indonesian B2B order totals with exact BigInt decimal math.
 * - PKP_12_DPP_11_12: DPP Nilai Lain = 11/12 * subtotal, PPN 12% * DPP = effective 11%
 * - PKP_11: DPP = subtotal, PPN 11%
 * - NON_PKP: DPP = subtotal, PPN 0%
 */
export function computeOrderTotals(
  lines: LineCalculationResult[],
  taxConfig: TaxConfig,
  overrideShippingCostSen?: bigint,
): OrderTotalsResult {
  let baseSubtotalSen = BigInt(0);
  let subtotalSen = BigInt(0);
  let tierDiscountTotalSen = BigInt(0);

  for (const line of lines) {
    baseSubtotalSen += line.baseLineTotalSen;
    subtotalSen += line.lineTotalSen;
    tierDiscountTotalSen += line.tierDiscountSen;
  }

  let dppAmountSen = subtotalSen;
  let taxAmountSen = BigInt(0);
  let taxRatePercent = '0.00';

  if (taxConfig.scheme === 'PKP_12_DPP_11_12') {
    dppAmountSen = roundToFullRupiahSen(divRoundHalfUp(subtotalSen * BigInt(11), BigInt(12)));
    taxAmountSen = roundToFullRupiahSen(divRoundHalfUp(dppAmountSen * BigInt(12), BigInt(100)));
    taxRatePercent = '12.00';
  } else if (taxConfig.scheme === 'PKP_11') {
    dppAmountSen = roundToFullRupiahSen(subtotalSen);
    taxAmountSen = roundToFullRupiahSen(divRoundHalfUp(dppAmountSen * BigInt(11), BigInt(100)));
    taxRatePercent = '11.00';
  } else {
    dppAmountSen = subtotalSen;
    taxAmountSen = BigInt(0);
    taxRatePercent = '0.00';
  }

  const threshold = taxConfig.freeShippingMinSubtotalSen ?? null;
  const isFreeShipping = threshold !== null && threshold >= BigInt(0) && subtotalSen >= threshold;

  let shippingCostSen = BigInt(0);
  if (overrideShippingCostSen !== undefined) {
    shippingCostSen = overrideShippingCostSen;
  } else if (!isFreeShipping && taxConfig.defaultShippingCostSen) {
    shippingCostSen = taxConfig.defaultShippingCostSen;
  }

  const grandTotalSen = subtotalSen + taxAmountSen + shippingCostSen;

  return {
    subtotalSen,
    baseSubtotalSen,
    tierDiscountTotalSen,
    dppAmountSen,
    taxRatePercent,
    taxAmountSen,
    shippingCostSen,
    grandTotalSen,
    isFreeShipping,
  };
}

export function computePriceDropPercent(oldPrice: string | number, newPrice: string | number): number {
  const oldSen = toSen(oldPrice);
  const newSen = toSen(newPrice);
  if (oldSen <= BigInt(0) || newSen >= oldSen) return 0;
  const diff = oldSen - newSen;
  const scaled = divRoundHalfUp(diff * BigInt(10000), oldSen);
  return Number(scaled) / 100;
}

export function computeGrossMarginPercent(revenueSen: bigint, costSen: bigint): number {
  if (revenueSen <= BigInt(0)) return 0;
  const profit = revenueSen - costSen;
  const scaled = divRoundHalfUp(profit * BigInt(10000), revenueSen);
  return Number(scaled) / 100;
}
