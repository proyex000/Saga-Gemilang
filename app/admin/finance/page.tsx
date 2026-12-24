import React from 'react';
import { redirect } from 'next/navigation';
import { Download } from 'lucide-react';
import { getSession } from '@/lib/auth';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { formatIDR, toSen } from '@/lib/domain/money';
import { formatWibDate, getReceivableAgingBucket } from '@/lib/domain/wib';
import { BackofficeShell } from '@/components/backoffice/portal-shell';
import { ADMIN_NAV_ITEMS } from '@/lib/portal-nav';
import { SemanticStatusBadge } from '@/components/ui/status-badge';

export const dynamic = 'force-dynamic';

export default async function AdminFinancePage() {
  const session = await getSession('ADMIN');
  if (!session) redirect('/admin/login');

  const payments = isDatabaseConfigured()
    ? await prisma.payment.findMany({
        include: { order: { select: { orderNumber: true, companyNameSnapshot: true } } },
        orderBy: { createdAt: 'desc' },
        take: 100,
      })
    : [];

  const tempoOrders = isDatabaseConfigured()
    ? await prisma.order.findMany({
        where: {
          paymentMethod: 'TEMPO',
          dueDate: { not: null },
          status: { notIn: ['PAID', 'COMPLETED', 'CANCELLED'] },
        },
        orderBy: { dueDate: 'asc' },
        take: 50,
      })
    : [];

  return (
    <BackofficeShell portalLabel="Portal Administrator" portalScope="ADMIN" userName={session.user.fullName} navItems={ADMIN_NAV_ITEMS}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">Keuangan, Pembayaran &amp; PPN</h1>
          <p className="mt-1 text-sm text-[#666670]">
            Verifikasi multi-pembayaran/DP, deteksi duplikasi bukti transfer, dan umur piutang Tempo (WIB).
          </p>
        </div>
        <a href="/api/admin/finance/export" className="inline-flex h-10 items-center gap-2 rounded-md bg-[#1A1A1A] px-4 text-sm font-medium text-white hover:bg-[#2E2E32]">
          <Download className="h-4 w-4" aria-hidden="true" />
          Ekspor CSV (PPN &amp; Penjualan)
        </a>
      </div>

      <div className="mt-6 rounded-xl border border-[#E6E6EB] bg-white">
        <div className="border-b border-[#E6E6EB] px-5 py-4">
          <h2 className="text-base font-semibold text-[#1A1A1A]">Antrean &amp; Riwayat Pembayaran</h2>
        </div>
        {payments.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#666670]">Belum ada bukti pembayaran masuk.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E6E6EB] bg-[#F8F8FA] text-left text-xs text-[#666670]">
                  <th className="px-4 py-3 font-medium">Pesanan</th>
                  <th className="px-4 py-3 font-medium">Pelanggan</th>
                  <th className="px-4 py-3 text-right font-medium">Nominal</th>
                  <th className="px-4 py-3 font-medium">Ref. Bank</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E6EB]">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 tabular-nums font-medium">{p.order.orderNumber}</td>
                    <td className="px-4 py-3">{p.order.companyNameSnapshot}</td>
                    <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap font-semibold">
                      {formatIDR(p.amount.toString())}
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums">{p.bankReferenceNumber ?? '-'}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <SemanticStatusBadge
                          label={p.status}
                          tone={p.status === 'VERIFIED' ? 'success' : p.status === 'REJECTED' ? 'danger' : 'info'}
                        />
                        {p.duplicateWarning ? (
                          <SemanticStatusBadge label="Potensi Duplikat" tone="danger" />
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="mt-6 rounded-xl border border-[#E6E6EB] bg-white">
        <div className="border-b border-[#E6E6EB] px-5 py-4">
          <h2 className="text-base font-semibold text-[#1A1A1A]">Umur Piutang Tempo (WIB)</h2>
        </div>
        {tempoOrders.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#666670]">Tidak ada piutang Tempo aktif.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E6E6EB] bg-[#F8F8FA] text-left text-xs text-[#666670]">
                  <th className="px-4 py-3 font-medium">Pesanan</th>
                  <th className="px-4 py-3 font-medium">Pelanggan</th>
                  <th className="px-4 py-3 font-medium">Jatuh Tempo</th>
                  <th className="px-4 py-3 text-right font-medium">Sisa Tagihan</th>
                  <th className="px-4 py-3 font-medium">Kategori Umur</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E6EB]">
                {tempoOrders.map((o) => {
                  const aging = getReceivableAgingBucket(o.dueDate!);
                  const remain = toSen(o.grandTotal.toString()) - toSen(o.totalPaidVerified.toString());
                  return (
                    <tr key={o.id}>
                      <td className="px-4 py-3 tabular-nums font-medium">{o.orderNumber}</td>
                      <td className="px-4 py-3">{o.companyNameSnapshot}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-xs">{formatWibDate(o.dueDate!)}</td>
                      <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap font-semibold">
                        {formatIDR(remain > BigInt(0) ? remain : BigInt(0), true)}
                      </td>
                      <td className="px-4 py-3">
                        <SemanticStatusBadge
                          label={`${aging.bucket} hari`}
                          tone={aging.bucket === '31+' ? 'danger' : aging.bucket === '15-30' ? 'warning' : 'success'}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </BackofficeShell>
  );
}
