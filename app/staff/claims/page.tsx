import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { formatWibDateTime } from '@/lib/domain/wib';
import { BackofficeShell } from '@/components/backoffice/portal-shell';
import { STAFF_NAV_ITEMS } from '@/lib/portal-nav';
import { SemanticStatusBadge } from '@/components/ui/status-badge';

export const dynamic = 'force-dynamic';

export default async function StaffClaimsPage() {
  const session = await getSession('STAFF');
  if (!session) redirect('/staff/login');

  const claims = isDatabaseConfigured()
    ? await prisma.orderClaim.findMany({
        include: { order: { select: { orderNumber: true } }, company: { select: { companyName: true } } },
        orderBy: { createdAt: 'desc' },
        take: 100,
      })
    : [];

  return (
    <BackofficeShell portalLabel="Portal Operasional Staf" portalScope="STAFF" userName={session.user.fullName} navItems={STAFF_NAV_ITEMS}>
      <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">Klaim &amp; Kendala Pesanan</h1>
      <div className="mt-6 overflow-x-auto rounded-xl border border-[#E6E6EB] bg-white">
        {claims.length === 0 ? (
          <p className="p-10 text-center text-sm text-[#666670]">Belum ada laporan klaim aktif.</p>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E6E6EB] bg-[#F8F8FA] text-left text-xs text-[#666670]">
                <th className="px-4 py-3 font-medium">No. Klaim</th>
                <th className="px-4 py-3 font-medium">Pesanan</th>
                <th className="px-4 py-3 font-medium">Pelanggan</th>
                <th className="px-4 py-3 font-medium">Jenis</th>
                <th className="px-4 py-3 font-medium">Tanggal</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E6EB]">
              {claims.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 tabular-nums font-medium">{c.claimNumber}</td>
                  <td className="px-4 py-3 tabular-nums">{c.order.orderNumber}</td>
                  <td className="px-4 py-3">{c.company.companyName}</td>
                  <td className="px-4 py-3 text-xs">{c.type}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-[#666670]">{formatWibDateTime(c.createdAt)}</td>
                  <td className="px-4 py-3"><SemanticStatusBadge label={c.status} tone="warning" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </BackofficeShell>
  );
}
