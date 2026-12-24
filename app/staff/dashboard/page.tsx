import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { BackofficeShell } from '@/components/backoffice/portal-shell';
import { STAFF_NAV_ITEMS } from '@/lib/portal-nav';

export const dynamic = 'force-dynamic';

export default async function StaffDashboardPage() {
  const session = await getSession('STAFF');
  if (!session) redirect('/staff/login');

  let newOrders = 0;
  let pendingProofs = 0;
  let openRfqs = 0;
  let lowStock = 0;
  let openClaims = 0;

  if (isDatabaseConfigured()) {
    const [o, p, r, l, c] = await Promise.all([
      prisma.order.count({ where: { status: { in: ['PENDING_CONFIRMATION', 'PROCESSING'] } } }),
      prisma.payment.count({ where: { status: 'SUBMITTED' } }),
      prisma.rfqRequest.count({ where: { status: { in: ['SUBMITTED', 'REVIEWING'] } } }),
      prisma.product.count({ where: { deletedAt: null, stockQty: { lte: 10 } } }),
      prisma.orderClaim.count({ where: { status: { in: ['OPEN', 'INVESTIGATING'] } } }),
    ]);
    newOrders = o;
    pendingProofs = p;
    openRfqs = r;
    lowStock = l;
    openClaims = c;
  }

  const cards = [
    { label: 'Pesanan Perlu Proses', value: newOrders, href: '/staff/orders' },
    { label: 'Bukti Transfer Masuk', value: pendingProofs, href: '/staff/orders' },
    { label: 'RFQ Terbuka', value: openRfqs, href: '/staff/rfq' },
    { label: 'Peringatan Stok Rendah', value: lowStock, href: '/staff/products' },
    { label: 'Klaim Aktif', value: openClaims, href: '/staff/claims' },
  ];

  return (
    <BackofficeShell
      portalLabel="Portal Operasional Staf"
      portalScope="STAFF"
      userName={session.user.fullName}
      navItems={STAFF_NAV_ITEMS}
    >
      <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">Ringkasan Operasional</h1>
      <p className="mt-1 text-sm text-[#666670]">
        Pantau antrean pesanan, peninjauan bukti transfer, stok rendah, dan permintaan penawaran.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="rounded-xl border border-[#E6E6EB] bg-white p-5 transition-colors hover:border-[#B82026]"
          >
            <p className="text-xs font-medium text-[#666670]">{card.label}</p>
            <p className="mt-2 tabular-nums text-3xl font-bold text-[#1A1A1A]">{card.value}</p>
          </Link>
        ))}
      </div>
    </BackofficeShell>
  );
}
