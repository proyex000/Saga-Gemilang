import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { formatIDR } from '@/lib/domain/money';
import { BackofficeShell } from '@/components/backoffice/portal-shell';
import { ADMIN_NAV_ITEMS } from '@/lib/portal-nav';
import { SemanticStatusBadge } from '@/components/ui/status-badge';

export const dynamic = 'force-dynamic';

export default async function AdminProductsPage() {
  const session = await getSession('ADMIN');
  if (!session) redirect('/admin/login');

  const [products, priceRequests] = isDatabaseConfigured()
    ? await Promise.all([
        prisma.product.findMany({
          where: { deletedAt: null },
          include: { category: { select: { name: true } } },
          orderBy: { updatedAt: 'desc' },
          take: 200,
        }),
        prisma.priceChangeRequest.findMany({
          where: { status: 'PENDING' },
          include: { product: { select: { name: true, sku: true } }, requestedBy: { select: { fullName: true } } },
          orderBy: { createdAt: 'desc' },
        }),
      ])
    : [[], []];

  return (
    <BackofficeShell portalLabel="Portal Administrator" portalScope="ADMIN" userName={session.user.fullName} navItems={ADMIN_NAV_ITEMS}>
      <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">Produk, HPP &amp; Persetujuan Harga</h1>

      {priceRequests.length > 0 ? (
        <div className="mt-6 rounded-xl border border-[#F8DFB0] bg-[#FEF6E7] p-5">
          <h2 className="text-sm font-semibold text-[#B45309]">Pengajuan Penurunan Harga Menunggu Persetujuan ({priceRequests.length})</h2>
          <ul className="mt-3 space-y-2 text-xs">
            {priceRequests.map((req) => (
              <li key={req.id} className="flex flex-wrap justify-between gap-2 rounded bg-white p-3">
                <span>
                  <strong>{req.product.name}</strong> ({req.product.sku}) — diajukan oleh {req.requestedBy.fullName}
                </span>
                <span className="tabular-nums font-semibold">
                  {formatIDR(req.oldBasePrice.toString())} → {formatIDR(req.newBasePrice.toString())} (-{req.dropPercent.toString()}%)
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-6 overflow-x-auto rounded-xl border border-[#E6E6EB] bg-white">
        {products.length === 0 ? (
          <p className="p-10 text-center text-sm text-[#666670]">Belum ada produk terdaftar.</p>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E6E6EB] bg-[#F8F8FA] text-left text-xs text-[#666670]">
                <th className="px-4 py-3 font-medium">SKU</th>
                <th className="px-4 py-3 font-medium">Nama Produk</th>
                <th className="px-4 py-3 text-right font-medium">HPP</th>
                <th className="px-4 py-3 text-right font-medium">Harga Jual</th>
                <th className="px-4 py-3 text-right font-medium">Stok</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E6EB]">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 tabular-nums text-xs text-[#666670]">{p.sku}</td>
                  <td className="px-4 py-3 font-medium">{p.name}</td>
                  <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap text-[#666670]">
                    {formatIDR(p.costPrice.toString())}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap font-semibold">
                    {formatIDR(p.basePrice.toString())}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{p.stockQty}</td>
                  <td className="px-4 py-3">
                    <SemanticStatusBadge label={p.isActive ? 'Aktif' : 'Nonaktif'} tone={p.isActive ? 'success' : 'neutral'} />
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
