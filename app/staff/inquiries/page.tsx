import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { formatWibDateTime } from '@/lib/domain/wib';
import { BackofficeShell } from '@/components/backoffice/portal-shell';
import { STAFF_NAV_ITEMS } from '@/lib/portal-nav';

export const dynamic = 'force-dynamic';

export default async function StaffInquiriesPage() {
  const session = await getSession('STAFF');
  if (!session) redirect('/staff/login');

  const inquiries = isDatabaseConfigured()
    ? await prisma.inquiry.findMany({ orderBy: { createdAt: 'desc' }, take: 100 })
    : [];

  return (
    <BackofficeShell portalLabel="Portal Operasional Staf" portalScope="STAFF" userName={session.user.fullName} navItems={STAFF_NAV_ITEMS}>
      <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">Pesan Masuk</h1>
      <div className="mt-6 space-y-3">
        {inquiries.length === 0 ? (
          <div className="rounded-xl border border-[#E6E6EB] bg-white p-10 text-center text-sm text-[#666670]">
            Belum ada pesan masuk dari halaman kontak.
          </div>
        ) : (
          inquiries.map((inq) => (
            <div key={inq.id} className="rounded-xl border border-[#E6E6EB] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[#1A1A1A]">{inq.subject}</h2>
                <span className="text-xs text-[#666670]">{formatWibDateTime(inq.createdAt)}</span>
              </div>
              <p className="mt-1 text-xs text-[#666670]">
                {inq.name}{inq.companyName ? ` (${inq.companyName})` : ''} · {inq.email} · {inq.whatsapp}
              </p>
              <p className="mt-3 text-sm text-[#2E2E32]">{inq.message}</p>
            </div>
          ))
        )}
      </div>
    </BackofficeShell>
  );
}
