import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { formatWibDateTime } from '@/lib/domain/wib';
import { BackofficeShell } from '@/components/backoffice/portal-shell';
import { ADMIN_NAV_ITEMS } from '@/lib/portal-nav';

export const dynamic = 'force-dynamic';

export default async function AdminAuditLogsPage() {
  const session = await getSession('ADMIN');
  if (!session) redirect('/admin/login');
  const logs = isDatabaseConfigured()
    ? await prisma.auditLog.findMany({
        include: { actor: { select: { fullName: true, email: true } } },
        orderBy: { createdAt: 'desc' },
        take: 150,
      })
    : [];

  return (
    <BackofficeShell portalLabel="Portal Administrator" portalScope="ADMIN" userName={session.user.fullName} navItems={ADMIN_NAV_ITEMS}>
      <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">Riwayat Aktivitas</h1>
      <p className="mt-1 text-sm text-[#666670]">
        Catatan permanen seluruh perubahan penting di dalam sistem (hanya baca).
      </p>
      <div className="mt-6 overflow-x-auto rounded-xl border border-[#E6E6EB] bg-white">
        {logs.length === 0 ? (
          <p className="p-10 text-center text-sm text-[#666670]">Belum ada riwayat aktivitas tercatat.</p>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E6E6EB] bg-[#F8F8FA] text-left text-xs text-[#666670]">
                <th className="px-4 py-3 font-medium">Waktu (WIB)</th>
                <th className="px-4 py-3 font-medium">Pengguna</th>
                <th className="px-4 py-3 font-medium">Tindakan</th>
                <th className="px-4 py-3 font-medium">Entitas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E6EB]">
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-[#666670]">{formatWibDateTime(log.createdAt)}</td>
                  <td className="px-4 py-3 text-xs">{log.actor?.fullName ?? 'Sistem'}</td>
                  <td className="px-4 py-3 font-medium text-xs">{log.action}</td>
                  <td className="px-4 py-3 tabular-nums text-xs text-[#666670]">{log.entityType} · {log.entityId}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </BackofficeShell>
  );
}
