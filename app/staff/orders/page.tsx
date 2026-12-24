import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { formatWibDateTime } from '@/lib/domain/wib';
import { BackofficeShell } from '@/components/backoffice/portal-shell';
import { STAFF_NAV_ITEMS } from '@/lib/portal-nav';
import { OrderStatusBadge } from '@/components/ui/status-badge';

export const dynamic = 'force-dynamic';

export default async function StaffOrdersPage() {
  const session = await getSession('STAFF');
  if (!session) redirect('/staff/login');

  const orders = isDatabaseConfigured()
    ? await prisma.order.findMany({
        select: {
          id: true,
          orderNumber: true,
          companyNameSnapshot: true,
          status: true,
          courierName: true,
          trackingNumber: true,
          createdAt: true,
          items: { select: { id: true, quantity: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      })
    : [];

  return (
    <BackofficeShell
      portalLabel="Portal Operasional Staf"
      portalScope="STAFF"
      userName={session.user.fullName}
      navItems={STAFF_NAV_ITEMS}
    >
      <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">Operasional Pesanan</h1>
      <p className="mt-1 text-sm text-[#666670]">
        Proses pemenuhan barang, input kurir/resi, dan cetak surat jalan.
      </p>

      <div className="mt-6 overflow-x-auto rounded-xl border border-[#E6E6EB] bg-white">
        {orders.length === 0 ? (
          <p className="p-10 text-center text-sm text-[#666670]">Belum ada pesanan masuk.</p>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E6E6EB] bg-[#F8F8FA] text-left text-xs text-[#666670]">
                <th className="px-4 py-3 font-medium">No. Pesanan</th>
                <th className="px-4 py-3 font-medium">Pelanggan</th>
                <th className="px-4 py-3 font-medium">Waktu (WIB)</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Pengiriman</th>
                <th className="px-4 py-3 text-right font-medium">Surat Jalan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E6EB]">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-3 tabular-nums font-medium text-[#1A1A1A]">{o.orderNumber}</td>
                  <td className="px-4 py-3">{o.companyNameSnapshot}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-[#666670]">{formatWibDateTime(o.createdAt)}</td>
                  <td className="px-4 py-3"><OrderStatusBadge status={o.status} /></td>
                  <td className="px-4 py-3 text-xs text-[#666670]">{o.courierName ? `${o.courierName} · ${o.trackingNumber ?? '-'}` : '-'}</td>
                  <td className="px-4 py-3 text-right">
                    <a href={`/api/orders/${encodeURIComponent(o.orderNumber)}/pdf?kind=SURAT_JALAN`} className="text-xs font-medium text-[#B82026] hover:underline">
                      Cetak PDF
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </BackofficeShell>
  );
}
