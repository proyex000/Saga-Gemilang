import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { formatWibDateTime } from '@/lib/domain/wib';
import { BackofficeShell } from '@/components/backoffice/portal-shell';
import { STAFF_NAV_ITEMS } from '@/lib/portal-nav';
import { SemanticStatusBadge } from '@/components/ui/status-badge';

export const dynamic = 'force-dynamic';

export default async function StaffRfqPage() {
  const session = await getSession('STAFF');
  if (!session) redirect('/staff/login');

  const rfqs = isDatabaseConfigured()
    ? await prisma.rfqRequest.findMany({ include: { items: true }, orderBy: { createdAt: 'desc' }, take: 100 })
    : [];

  return (
    <BackofficeShell portalLabel="Portal Operasional Staf" portalScope="STAFF" userName={session.user.fullName} navItems={STAFF_NAV_ITEMS}>
      <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">Permintaan Penawaran (RFQ)</h1>
      <div className="mt-6 overflow-x-auto rounded-xl border border-[#E6E6EB] bg-white">
        {rfqs.length === 0 ? (
          <p className="p-10 text-center text-sm text-[#666670]">Belum ada permintaan penawaran masuk.</p>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E6E6EB] bg-[#F8F8FA] text-left text-xs text-[#666670]">
                <th className="px-4 py-3 font-medium">No. RFQ</th>
                <th className="px-4 py-3 font-medium">Perusahaan</th>
                <th className="px-4 py-3 font-medium">Kontak</th>
                <th className="px-4 py-3 font-medium">Waktu (WIB)</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E6EB]">
              {rfqs.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 tabular-nums font-medium">{r.rfqNumber}</td>
                  <td className="px-4 py-3">{r.companyName}</td>
                  <td className="px-4 py-3 text-xs text-[#666670]">{r.contactName} · {r.whatsapp}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-[#666670]">{formatWibDateTime(r.createdAt)}</td>
                  <td className="px-4 py-3"><SemanticStatusBadge label={r.status} tone="info" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </BackofficeShell>
  );
}
