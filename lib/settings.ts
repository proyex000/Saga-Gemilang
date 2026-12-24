import { isDatabaseConfigured, prisma } from './prisma';
import type { TaxSchemeCode } from './domain/money';
import type { Prisma } from '@prisma/client';

export interface BankAccountSetting {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

export interface StoreSettings {
  companyName: string;
  tagline: string;
  whatsappNumber: string;
  companyAddress: string | null;
  companyEmail: string | null;
  companyNpwp: string | null;
  taxScheme: TaxSchemeCode;
  priceVisibility: 'PUBLIC' | 'LOGIN_REQUIRED';
  npwpRequiredOnOnboarding: boolean;
  staffMaxPriceDropPercent: number;
  shippingPolicyNote: string;
  freeShippingMinSubtotal: string | null;
  defaultShippingCost: string | null;
  bankAccounts: BankAccountSetting[];
}

export const DEFAULT_WHATSAPP_DISPLAY = '+62 812-7535-396';
export const DEFAULT_WHATSAPP_DIGITS = '628127535396';

export const DEFAULT_SETTINGS: StoreSettings = {
  companyName: 'Saga Gemilang',
  tagline: 'Hospitality Supplier',
  whatsappNumber: DEFAULT_WHATSAPP_DIGITS,
  companyAddress: null,
  companyEmail: null,
  companyNpwp: null,
  taxScheme: 'PKP_12_DPP_11_12',
  priceVisibility: 'PUBLIC',
  npwpRequiredOnOnboarding: false,
  staffMaxPriceDropPercent: 10,
  shippingPolicyNote: 'Dikonfirmasi Admin setelah pesanan masuk',
  freeShippingMinSubtotal: null,
  defaultShippingCost: null,
  bankAccounts: [],
};

export function buildWhatsAppUrl(phoneDigits: string, message?: string): string {
  const digits = phoneDigits.replace(/\D/g, '') || DEFAULT_WHATSAPP_DIGITS;
  const base = `https://wa.me/${digits}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}

export async function getStoreSettings(): Promise<StoreSettings> {
  if (!isDatabaseConfigured()) return DEFAULT_SETTINGS;

  try {
    const rows = await prisma.systemSetting.findMany();
    if (rows.length === 0) return DEFAULT_SETTINGS;

    const map = new Map<string, unknown>();
    for (const row of rows) {
      map.set(row.key, row.valueJson);
    }

    const strOrNull = (key: string): string | null => {
      const val = map.get(key);
      return typeof val === 'string' && val.trim() ? val.trim() : null;
    };

    const strOrDefault = (key: string, fallback: string): string => {
      return strOrNull(key) ?? fallback;
    };

    const rawTax = map.get('taxScheme');
    const taxScheme: TaxSchemeCode =
      rawTax === 'PKP_11' || rawTax === 'NON_PKP' || rawTax === 'PKP_12_DPP_11_12'
        ? rawTax
        : DEFAULT_SETTINGS.taxScheme;

    const rawPriceVis = map.get('priceVisibility');
    const priceVisibility: 'PUBLIC' | 'LOGIN_REQUIRED' =
      rawPriceVis === 'LOGIN_REQUIRED' ? 'LOGIN_REQUIRED' : 'PUBLIC';

    const rawBank = map.get('bankAccounts');
    const bankAccounts: BankAccountSetting[] = Array.isArray(rawBank)
      ? rawBank
          .filter(
            (item): item is BankAccountSetting =>
              typeof item === 'object' &&
              item !== null &&
              typeof (item as Record<string, unknown>).bankName === 'string' &&
              typeof (item as Record<string, unknown>).accountNumber === 'string' &&
              typeof (item as Record<string, unknown>).accountHolder === 'string',
          )
          .slice(0, 10)
      : [];

    const rawDrop = map.get('staffMaxPriceDropPercent');
    const staffMaxPriceDropPercent =
      typeof rawDrop === 'number' && rawDrop >= 0 && rawDrop <= 100
        ? rawDrop
        : DEFAULT_SETTINGS.staffMaxPriceDropPercent;

    return {
      companyName: strOrDefault('companyName', DEFAULT_SETTINGS.companyName),
      tagline: strOrDefault('tagline', DEFAULT_SETTINGS.tagline),
      whatsappNumber: strOrDefault('whatsappNumber', DEFAULT_SETTINGS.whatsappNumber),
      companyAddress: strOrNull('companyAddress'),
      companyEmail: strOrNull('companyEmail'),
      companyNpwp: strOrNull('companyNpwp'),
      taxScheme,
      priceVisibility,
      npwpRequiredOnOnboarding: map.get('npwpRequiredOnOnboarding') === true,
      staffMaxPriceDropPercent,
      shippingPolicyNote: strOrDefault('shippingPolicyNote', DEFAULT_SETTINGS.shippingPolicyNote),
      freeShippingMinSubtotal: strOrNull('freeShippingMinSubtotal'),
      defaultShippingCost: strOrNull('defaultShippingCost'),
      bankAccounts,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function updateStoreSettings(
  updates: Partial<StoreSettings>,
): Promise<StoreSettings> {
  const entries = Object.entries(updates).filter(([, v]) => v !== undefined);
  await prisma.$transaction(
    entries.map(([key, val]) =>
      prisma.systemSetting.upsert({
        where: { key },
        create: { key, valueJson: val as Prisma.InputJsonValue },
        update: { valueJson: val as Prisma.InputJsonValue },
      }),
    ),
  );
  return getStoreSettings();
}
