/**
 * Exact IDR currency helpers using BigInt integer sen (1/100 IDR) to avoid floating-point drift.
 */
export function toSen(value: string | number | bigint): bigint {
  if (typeof value === 'bigint') {
    return value * BigInt(100);
  }
  const str = typeof value === 'number' ? value.toFixed(2) : value.trim().replace(/\s+/g, '');
  if (!/^-?\d+(\.\d{1,2})?$/.test(str)) {
    throw new Error(`Nilai harga tidak valid: ${str}`);
  }
  const negative = str.startsWith('-');
  const unsigned = negative ? str.slice(1) : str;
  const [whole, frac = ''] = unsigned.split('.');
  const fracPadded = (frac + '00').slice(0, 2);
  const result = BigInt(whole) * BigInt(100) + BigInt(fracPadded);
  return negative ? -result : result;
}

export function senToDecimalString(sen: bigint): string {
  const negative = sen < BigInt(0);
  const abs = negative ? -sen : sen;
  const whole = abs / BigInt(100);
  const frac = abs % BigInt(100);
  return `${negative ? '-' : ''}${whole.toString()}.${frac.toString().padStart(2, '0')}`;
}

export function formatIDR(value: string | number | bigint, isSen = false): string {
  const sen = isSen && typeof value === 'bigint' ? value : toSen(value);
  const negative = sen < BigInt(0);
  const abs = negative ? -sen : sen;
  const whole = abs / BigInt(100);
  const grouped = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${negative ? '-' : ''}Rp ${grouped}`;
}
