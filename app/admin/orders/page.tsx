import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { formatIDR } from '@/lib/domain/money';
import { formatWibDateTime } from '@/lib/domain/wib';
import { BackofficeShell } from '@/components/backoffice/portal-shell';
import { ADMIN_NAV_ITEMS } from '@/lib/portal-nav';
import { OrderStatusBadge } from '@/components/ui/status-badge';

export const dynamic = 'force-dynamic';

export default async function AdminOrdersPage() {
  const session = await getSession('ADMIN');
  if (!session) redirect('/admin/login');

  const orders = isDatabaseConfigured()
    ? await prisma.order.findMany({ orderBy: { createdAt: 'desc' }, take: 100 })
    : [];

  return (
    <BackofficeShell portalLabel="Portal Administrator" portalScope="ADMIN" userName={session.user.fullName} navItems={ADMIN_NAV_ITEMS}>
      <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">Manajemen Pesanan</h1>
      <div className="mt-6 overflow-x-auto rounded-xl border border-[#E6E6EB] bg-white">
        {orders.length === 0 ? (
          <p className="p-10 text-center text-sm text-[#666670]">Belum ada pesanan masuk.</p>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E6E6EB] bg-[#F8F8FA] text-left text-xs text-[#666670]">
                <th className="px-4 py-3 font-medium">No. Pesanan</th>
                <th className="px-4 py-3 font-medium">Perusahaan</th>
                <th className="px-4 py-3 font-medium">Tanggal (WIB)</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Total</th>
                <th className="px-4 py-3 font-medium">NSFP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E6EB]">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-3 tabular-nums font-medium">{o.orderNumber}</td>
                  <td className="px-4 py-3">{o.companyNameSnapshot}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-[#666670]">{formatWibDateTime(o.createdAt)}</td>
                  <td className="px-4 py-3"><OrderStatusBadge status={o.status} /></td>
                  <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap font-semibold">
                    {formatIDR(o.grandTotal.toString())}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-xs">{o.nsfpNumber ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </BackofficeShell>
  );
}
