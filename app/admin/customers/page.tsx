import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { formatIDR } from '@/lib/domain/money';
import { BackofficeShell } from '@/components/backoffice/portal-shell';
import { ADMIN_NAV_ITEMS } from '@/lib/portal-nav';
import { SemanticStatusBadge } from '@/components/ui/status-badge';

export const dynamic = 'force-dynamic';

export default async function AdminCustomersPage() {
  const session = await getSession('ADMIN');
  if (!session) redirect('/admin/login');
  const customers = isDatabaseConfigured()
    ? await prisma.companyProfile.findMany({ orderBy: { createdAt: 'desc' }, take: 100 })
    : [];

  return (
    <BackofficeShell portalLabel="Portal Administrator" portalScope="ADMIN" userName={session.user.fullName} navItems={ADMIN_NAV_ITEMS}>
      <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">Pelanggan B2B &amp; Limit Kredit</h1>
      <div className="mt-6 overflow-x-auto rounded-xl border border-[#E6E6EB] bg-white">
        {customers.length === 0 ? (
          <p className="p-10 text-center text-sm text-[#666670]">Belum ada pelanggan B2B terdaftar.</p>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E6E6EB] bg-[#F8F8FA] text-left text-xs text-[#666670]">
                <th className="px-4 py-3 font-medium">Perusahaan</th>
                <th className="px-4 py-3 font-medium">Jenis</th>
                <th className="px-4 py-3 font-medium">NPWP</th>
                <th className="px-4 py-3 text-right font-medium">Tempo</th>
                <th className="px-4 py-3 text-right font-medium">Limit Kredit</th>
                <th className="px-4 py-3 font-medium">Verifikasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E6EB]">
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-medium">{c.companyName}</td>
                  <td className="px-4 py-3 text-xs">{c.businessType}</td>
                  <td className="px-4 py-3 tabular-nums text-xs">{c.npwpNumber ?? '-'}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-xs">{c.paymentTermDays} hari</td>
                  <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">{formatIDR(c.creditLimit.toString())}</td>
                  <td className="px-4 py-3">
                    <SemanticStatusBadge label={c.isVerified ? 'Terverifikasi' : 'Menunggu'} tone={c.isVerified ? 'success' : 'warning'} />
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
