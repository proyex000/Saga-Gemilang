import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { StorefrontHeader } from '@/components/storefront/header';
import { StorefrontFooter } from '@/components/storefront/footer';
import { getSession } from '@/lib/auth';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { formatWibDateTime } from '@/lib/domain/wib';
import { getStoreSettings } from '@/lib/settings';
import { SemanticStatusBadge } from '@/components/ui/status-badge';

export const dynamic = 'force-dynamic';

export default async function AccountRfqPage() {
  const session = await getSession('BUYER');
  if (!session) redirect('/login');
  const settings = await getStoreSettings();

  const rfqs = isDatabaseConfigured()
    ? await prisma.rfqRequest.findMany({
        where: {
          OR: [
            { buyerUserId: session.user.id },
            ...(session.user.companyId ? [{ companyId: session.user.companyId }] : []),
          ],
        },
        include: { items: true, quotations: true },
        orderBy: { createdAt: 'desc' },
        take: 50,
      })
    : [];

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F8FA]">
      <StorefrontHeader isLoggedIn />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E6E6EB] pb-5">
          <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">Daftar Penawaran (RFQ)</h1>
          <nav className="flex items-center gap-4 text-sm font-medium">
            <Link href="/account/orders" className="text-[#666670] hover:text-[#1A1A1A]">Pesanan</Link>
            <Link href="/account/rfq" className="text-[#B82026]">Penawaran</Link>
            <Link href="/account/profile" className="text-[#666670] hover:text-[#1A1A1A]">Profil</Link>
          </nav>
        </div>

        {rfqs.length === 0 ? (
          <div className="mt-8 rounded-xl border border-dashed border-[#E6E6EB] bg-white px-6 py-16 text-center">
            <p className="text-base font-semibold text-[#1A1A1A]">Belum ada permintaan penawaran</p>
            <Link href="/rfq" className="mt-5 inline-flex h-10 items-center rounded-md bg-[#B82026] px-5 text-sm font-medium text-white hover:bg-[#8F161B]">
              Ajukan Penawaran
            </Link>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {rfqs.map((rfq) => (
              <div key={rfq.id} className="rounded-xl border border-[#E6E6EB] bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="tabular-nums text-sm font-semibold text-[#1A1A1A]">{rfq.rfqNumber}</p>
                    <p className="text-xs text-[#666670]">{formatWibDateTime(rfq.createdAt)} · {rfq.items.length} item</p>
                  </div>
                  <SemanticStatusBadge label={rfq.status} tone="info" />
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      <StorefrontFooter whatsappDigits={settings.whatsappNumber} />
    </div>
  );
}
