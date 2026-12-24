import { NextRequest, NextResponse } from 'next/server';
import { prisma, assertDatabaseConfigured } from '@/lib/prisma';
import { requireApiSession } from '@/lib/auth';
import { normalizeIndonesianPhone, onboardingInputSchema } from '@/lib/domain/validation';
import { getStoreSettings } from '@/lib/settings';
import { handleApiError } from '@/lib/api-utils';

export async function POST(req: NextRequest) {
  try {
    const auth = await requireApiSession(req, 'BUYER');
    if (auth.errorResponse || !auth.session) return auth.errorResponse!;

    assertDatabaseConfigured();
    const settings = await getStoreSettings();
    const body: unknown = await req.json();
    const parsed = onboardingInputSchema.parse(body);

    if (settings.npwpRequiredOnOnboarding && !parsed.npwpNumber?.trim()) {
      return NextResponse.json(
        { error: 'Nomor NPWP perusahaan wajib diisi sebelum melanjutkan pemesanan.' },
        { status: 400 },
      );
    }

    const whatsapp = normalizeIndonesianPhone(parsed.whatsapp);
    const shippingPhone = normalizeIndonesianPhone(parsed.shippingAddress.phone);
    const billingSrc = parsed.sameAsShipping || !parsed.billingAddress ? parsed.shippingAddress : parsed.billingAddress;
    const billingPhone = normalizeIndonesianPhone(billingSrc.phone);

    const company = await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: auth.session!.user.id } });
      let companyId = user?.companyId ?? null;

      if (companyId) {
        await tx.companyProfile.update({
          where: { id: companyId },
          data: {
            companyName: parsed.companyName,
            businessType: parsed.businessType,
            picName: parsed.picName,
            picTitle: parsed.picTitle ?? null,
            whatsapp,
            npwpNumber: parsed.npwpNumber?.trim() || null,
            nibNumber: parsed.nibNumber?.trim() || null,
            onboardingDone: true,
          },
        });
      } else {
        const created = await tx.companyProfile.create({
          data: {
            companyName: parsed.companyName,
            businessType: parsed.businessType,
            picName: parsed.picName,
            picTitle: parsed.picTitle ?? null,
            whatsapp,
            npwpNumber: parsed.npwpNumber?.trim() || null,
            nibNumber: parsed.nibNumber?.trim() || null,
            onboardingDone: true,
          },
        });
        companyId = created.id;
        await tx.user.update({
          where: { id: auth.session!.user.id },
          data: { companyId },
        });
      }

      await tx.address.updateMany({
        where: { companyId },
        data: { isDefault: false },
      });

      await tx.address.create({
        data: {
          companyId,
          label: parsed.shippingAddress.label,
          recipientName: parsed.shippingAddress.recipientName,
          phone: shippingPhone,
          streetAddress: parsed.shippingAddress.streetAddress,
          city: parsed.shippingAddress.city,
          province: parsed.shippingAddress.province,
          postalCode: parsed.shippingAddress.postalCode,
          isBilling: parsed.sameAsShipping,
          isDefault: true,
        },
      });

      if (!parsed.sameAsShipping && parsed.billingAddress) {
        await tx.address.create({
          data: {
            companyId,
            label: billingSrc.label,
            recipientName: billingSrc.recipientName,
            phone: billingPhone,
            streetAddress: billingSrc.streetAddress,
            city: billingSrc.city,
            province: billingSrc.province,
            postalCode: billingSrc.postalCode,
            isBilling: true,
            isDefault: false,
          },
        });
      }

      return tx.companyProfile.findUnique({ where: { id: companyId } });
    });

    return NextResponse.json({
      company,
      message: 'Profil perusahaan berhasil dilengkapi. Anda siap melanjutkan ke keranjang & checkout.',
    });
  } catch (err) {
    return handleApiError(err, 'onboarding-save');
  }
}
