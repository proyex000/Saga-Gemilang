import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { BackofficeShell } from '@/components/backoffice/portal-shell';
import { STAFF_NAV_ITEMS } from '@/lib/portal-nav';

export const dynamic = 'force-dynamic';

export default async function StaffCustomersPage() {
  const session = await getSession('STAFF');
  if (!session) redirect('/staff/login');

  const customers = isDatabaseConfigured()
    ? await prisma.companyProfile.findMany({ orderBy: { createdAt: 'desc' }, take: 100 })
    : [];

  return (
    <BackofficeShell portalLabel="Portal Operasional Staf" portalScope="STAFF" userName={session.user.fullName} navItems={STAFF_NAV_ITEMS}>
      <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">Direktori Pelanggan</h1>
      <div className="mt-6 overflow-x-auto rounded-xl border border-[#E6E6EB] bg-white">
        {customers.length === 0 ? (
          <p className="p-10 text-center text-sm text-[#666670]">Belum ada pelanggan B2B terdaftar.</p>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E6E6EB] bg-[#F8F8FA] text-left text-xs text-[#666670]">
                <th className="px-4 py-3 font-medium">Perusahaan</th>
                <th className="px-4 py-3 font-medium">Jenis Usaha</th>
                <th className="px-4 py-3 font-medium">PIC</th>
                <th className="px-4 py-3 font-medium">WhatsApp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E6EB]">
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-medium">{c.companyName}</td>
                  <td className="px-4 py-3 text-xs text-[#666670]">{c.businessType}</td>
                  <td className="px-4 py-3">{c.picName}</td>
                  <td className="px-4 py-3 tabular-nums">
                    <a href={`https://wa.me/${c.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="text-[#157347] hover:underline">
                      {c.whatsapp}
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
