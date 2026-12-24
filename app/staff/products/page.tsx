import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { formatIDR } from '@/lib/domain/money';
import { BackofficeShell } from '@/components/backoffice/portal-shell';
import { STAFF_NAV_ITEMS } from '@/lib/portal-nav';
import { SemanticStatusBadge } from '@/components/ui/status-badge';

export const dynamic = 'force-dynamic';

export default async function StaffProductsPage() {
  const session = await getSession('STAFF');
  if (!session) redirect('/staff/login');

  const products = isDatabaseConfigured()
    ? await prisma.product.findMany({
        where: { deletedAt: null },
        select: {
          id: true,
          sku: true,
          name: true,
          unit: true,
          basePrice: true,
          stockQty: true,
          lowStockThreshold: true,
          priceApprovalStatus: true,
          category: { select: { name: true } },
        },
        orderBy: { updatedAt: 'desc' },
        take: 200,
      })
    : [];

  return (
    <BackofficeShell
      portalLabel="Portal Operasional Staf"
      portalScope="STAFF"
      userName={session.user.fullName}
      navItems={STAFF_NAV_ITEMS}
    >
      <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">Produk &amp; Stok</h1>
      <p className="mt-1 text-sm text-[#666670]">
        Kelola ketersediaan stok barang dan harga jual produk katalog.
      </p>

      <div className="mt-6 overflow-x-auto rounded-xl border border-[#E6E6EB] bg-white">
        {products.length === 0 ? (
          <p className="p-10 text-center text-sm text-[#666670]">
            Belum ada produk terdaftar di katalog.
          </p>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E6E6EB] bg-[#F8F8FA] text-left text-xs text-[#666670]">
                <th className="px-4 py-3 font-medium">SKU</th>
                <th className="px-4 py-3 font-medium">Nama Produk</th>
                <th className="px-4 py-3 font-medium">Kategori</th>
                <th className="px-4 py-3 text-right font-medium">Harga Jual</th>
                <th className="px-4 py-3 text-right font-medium">Stok</th>
                <th className="px-4 py-3 font-medium">Status Harga</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E6EB]">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 tabular-nums text-xs text-[#666670]">{p.sku}</td>
                  <td className="px-4 py-3 font-medium text-[#1A1A1A]">{p.name}</td>
                  <td className="px-4 py-3 text-[#666670]">{p.category.name}</td>
                  <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap font-medium">
                    {formatIDR(p.basePrice.toString())}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    <span className={p.stockQty <= p.lowStockThreshold ? 'font-semibold text-[#991B1B]' : ''}>
                      {p.stockQty} {p.unit}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <SemanticStatusBadge
                      label={p.priceApprovalStatus === 'PENDING' ? 'Menunggu Persetujuan' : 'Aktif'}
                      tone={p.priceApprovalStatus === 'PENDING' ? 'warning' : 'success'}
                    />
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
