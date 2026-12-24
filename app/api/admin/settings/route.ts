import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { assertDatabaseConfigured } from '@/lib/prisma';
import { requireApiSession } from '@/lib/auth';
import { getStoreSettings, updateStoreSettings } from '@/lib/settings';
import { writeAuditLog } from '@/lib/audit';
import { handleApiError } from '@/lib/api-utils';

const settingsSchema = z.object({
  companyName: z.string().trim().min(2).max(120).optional(),
  tagline: z.string().trim().min(2).max(120).optional(),
  whatsappNumber: z.string().trim().min(8).max(32).optional(),
  companyAddress: z.string().max(500).nullable().optional(),
  companyEmail: z.string().max(191).nullable().optional(),
  companyNpwp: z.string().max(40).nullable().optional(),
  taxScheme: z.enum(['PKP_12_DPP_11_12', 'PKP_11', 'NON_PKP']).optional(),
  priceVisibility: z.enum(['PUBLIC', 'LOGIN_REQUIRED']).optional(),
  npwpRequiredOnOnboarding: z.boolean().optional(),
  staffMaxPriceDropPercent: z.number().min(0).max(100).optional(),
  shippingPolicyNote: z.string().max(255).optional(),
  freeShippingMinSubtotal: z.string().regex(/^\d+(\.\d{1,2})?$/).nullable().optional(),
  defaultShippingCost: z.string().regex(/^\d+(\.\d{1,2})?$/).nullable().optional(),
  bankAccounts: z
    .array(
      z.object({
        bankName: z.string().trim().min(2).max(80),
        accountNumber: z.string().trim().min(4).max(60),
        accountHolder: z.string().trim().min(2).max(150),
      }),
    )
    .max(10)
    .optional(),
});

export async function GET(req: NextRequest) {
  try {
    const auth = await requireApiSession(req, 'ADMIN');
    if (auth.errorResponse) return auth.errorResponse;
    assertDatabaseConfigured();
    const settings = await getStoreSettings();
    return NextResponse.json({ settings });
  } catch (err) {
    return handleApiError(err, 'admin-settings-get');
  }
}

export async function PUT(req: NextRequest) {
  try {
    const auth = await requireApiSession(req, 'ADMIN');
    if (auth.errorResponse || !auth.session) return auth.errorResponse!;
    assertDatabaseConfigured();

    const body: unknown = await req.json();
    const parsed = settingsSchema.parse(body);

    const before = await getStoreSettings();
    const updated = await updateStoreSettings(parsed);

    await writeAuditLog({
      actorUserId: auth.session.user.id,
      action: 'SYSTEM_SETTINGS_UPDATED',
      entityType: 'SystemSetting',
      entityId: 'global',
      before,
      after: updated,
    });

    return NextResponse.json({ settings: updated, message: 'Pengaturan berhasil disimpan.' });
  } catch (err) {
    return handleApiError(err, 'admin-settings-put');
  }
}
