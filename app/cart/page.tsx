import React from 'react';
import Link from 'next/link';
import { StorefrontHeader } from '@/components/storefront/header';
import { StorefrontFooter } from '@/components/storefront/footer';
import { getSession } from '@/lib/auth';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { formatIDR, computeOrderTotals, resolveUnitPriceTier, senToDecimalString, toSen } from '@/lib/domain/money';
import { getStoreSettings } from '@/lib/settings';
import { CartClient } from '@/components/buyer/cart-checkout-client';

export const dynamic = 'force-dynamic';

export default async function CartPage() {
  const [session, settings] = await Promise.all([getSession('BUYER'), getStoreSettings()]);

  if (!session) {
    return (
      <div className="flex min-h-screen flex-col bg-[#F8F8FA]">
        <StorefrontHeader />
        <main className="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center px-4 py-20 text-center">
          <h1 className="text-2xl font-bold text-[#1A1A1A]">Keranjang Belanja</h1>
          <p className="mt-2 text-sm text-[#666670]">
            Silakan masuk ke akun pembeli terlebih dahulu untuk menambahkan produk dan melihat
            ringkasan harga grosir Anda.
          </p>
          <div className="mt-6 flex gap-3">
            <Link href="/login" className="inline-flex h-10 items-center rounded-md bg-[#B82026] px-5 text-sm font-medium text-white hover:bg-[#8F161B]">
              Masuk
            </Link>
            <Link href="/catalog" className="inline-flex h-10 items-center rounded-md border border-[#E6E6EB] bg-white px-5 text-sm font-medium text-[#1A1A1A] hover:bg-[#F8F8FA]">
              Lihat Katalog
            </Link>
          </div>
        </main>
        <StorefrontFooter whatsappDigits={settings.whatsappNumber} />
      </div>
    );
  }

  const rows = isDatabaseConfigured()
    ? await prisma.cart.findUnique({
        where: { userId: session.user.id },
        include: {
          items: {
            include: {
              product: { include: { priceTiers: { orderBy: { minQty: 'asc' } } } },
            },
          },
        },
      })
    : null;

  const lineResults = (rows?.items ?? []).map((item) =>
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

  const initialItems = (rows?.items ?? []).map((item, idx) => ({
    productId: item.productId,
    slug: item.product.slug,
    sku: item.product.sku,
    name: item.product.name,
    unit: item.product.unit,
    moq: item.product.moq,
    orderMultiple: item.product.orderMultiple,
    stockQty: item.product.stockQty,
    quantity: item.quantity,
    unitPrice: senToDecimalString(lineResults[idx].appliedUnitPriceSen),
    lineTotal: senToDecimalString(lineResults[idx].lineTotalSen),
  }));

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F8FA]">
      <StorefrontHeader isLoggedIn cartCount={initialItems.length} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold tracking-tight text-[#1A1A1A]">Keranjang Belanja</h1>
        <div className="mt-8">
          <CartClient
            initialItems={initialItems}
            subtotalText={formatIDR(totals.subtotalSen, true)}
            taxText={formatIDR(totals.taxAmountSen, true)}
            shippingText={totals.isFreeShipping ? 'Gratis Ongkir' : 'Dikonfirmasi Admin'}
            grandTotalText={formatIDR(totals.grandTotalSen, true)}
            taxLabel={settings.taxScheme === 'NON_PKP' ? 'PPN (0%)' : 'PPN'}
          />
        </div>
      </main>
      <StorefrontFooter whatsappDigits={settings.whatsappNumber} />
    </div>
  );
}
