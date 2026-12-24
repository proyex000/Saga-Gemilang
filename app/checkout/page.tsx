import React from 'react';
import { redirect } from 'next/navigation';
import { StorefrontHeader } from '@/components/storefront/header';
import { StorefrontFooter } from '@/components/storefront/footer';
import { getSession } from '@/lib/auth';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { computeOrderTotals, formatIDR, resolveUnitPriceTier, toSen } from '@/lib/domain/money';
import { buildWhatsAppUrl, getStoreSettings } from '@/lib/settings';
import { CheckoutFormClient } from '@/components/buyer/cart-checkout-client';

export const dynamic = 'force-dynamic';

export default async function CheckoutPage() {
  const session = await getSession('BUYER');
  if (!session) redirect('/login');
  if (!session.user.companyId) redirect('/onboarding');

  const settings = await getStoreSettings();
  if (!isDatabaseConfigured()) redirect('/cart');

  const [company, addresses, cart] = await Promise.all([
    prisma.companyProfile.findUnique({ where: { id: session.user.companyId } }),
    prisma.address.findMany({ where: { companyId: session.user.companyId }, orderBy: { isDefault: 'desc' } }),
    prisma.cart.findUnique({
      where: { userId: session.user.id },
      include: { items: { include: { product: { include: { priceTiers: true } } } } },
    }),
  ]);

  if (!company || !company.onboardingDone || addresses.length === 0) redirect('/onboarding');
  if (!cart || cart.items.length === 0) redirect('/cart');

  const lineResults = cart.items.map((item) =>
    resolveUnitPriceTier({
      quantity: item.quantity,
      basePrice: item.product.basePrice.toString(),
      tiers: item.product.priceTiers.map((t) => ({ minQty: t.minQty, unitPrice: t.unitPrice.toString() })),
    }),
  );

  const totals = computeOrderTotals(lineResults, {
    scheme: settings.taxScheme,
    freeShippingMinSubtotalSen: settings.freeShippingMinSubtotal ? toSen(settings.freeShippingMinSubtotal) : null,
    defaultShippingCostSen: settings.defaultShippingCost ? toSen(settings.defaultShippingCost) : null,
  });

  const taxLabel =
    settings.taxScheme === 'NON_PKP'
      ? 'PPN (0%)'
      : settings.taxScheme === 'PKP_11'
        ? 'PPN (11%)'
        : 'PPN (12% × DPP 11/12)';

  const waUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Halo Saga Gemilang, saya dari ${company.companyName} ingin konfirmasi pesanan sebelum checkout.`,
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F8FA]">
      <StorefrontHeader isLoggedIn cartCount={cart.items.length} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold tracking-tight text-[#1A1A1A]">Checkout Pesanan</h1>
        <p className="mt-2 text-sm text-[#666670]">
          Periksa kembali alamat pengiriman dan rincian tagihan Anda untuk{' '}
          <strong className="text-[#1A1A1A]">{company.companyName}</strong>.
        </p>
        <div className="mt-8">
          <CheckoutFormClient
            addresses={addresses.map((a) => ({
              id: a.id,
              label: a.label,
              streetAddress: a.streetAddress,
              city: a.city,
            }))}
            canUseTempo={company.isVerified && company.paymentTermDays > 0}
            subtotalText={formatIDR(totals.subtotalSen, true)}
            dppText={formatIDR(totals.dppAmountSen, true)}
            taxLabel={taxLabel}
            taxText={formatIDR(totals.taxAmountSen, true)}
            shippingText={totals.isFreeShipping ? 'Gratis Ongkir' : 'Dikonfirmasi Admin'}
            grandTotalText={formatIDR(totals.grandTotalSen, true)}
            waUrl={waUrl}
          />
        </div>
      </main>
      <StorefrontFooter whatsappDigits={settings.whatsappNumber} />
    </div>
  );
}
