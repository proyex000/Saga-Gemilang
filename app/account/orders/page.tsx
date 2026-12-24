import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { StorefrontHeader } from '@/components/storefront/header';
import { StorefrontFooter } from '@/components/storefront/footer';
import { getSession } from '@/lib/auth';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { formatIDR } from '@/lib/domain/money';
import { formatWibDateTime } from '@/lib/domain/wib';
import { getStoreSettings } from '@/lib/settings';
import { OrderStatusBadge } from '@/components/ui/status-badge';
import { RepeatOrderButton } from '@/components/buyer/order-actions';

export const dynamic = 'force-dynamic';

export default async function AccountOrdersPage() {
  const session = await getSession('BUYER');
  if (!session) redirect('/login');
  const settings = await getStoreSettings();

  const orders =
    isDatabaseConfigured() && session.user.companyId
      ? await prisma.order.findMany({
          where: { companyId: session.user.companyId },
          orderBy: { createdAt: 'desc' },
          take: 50,
        })
      : [];

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F8FA]">
      <StorefrontHeader isLoggedIn />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E6E6EB] pb-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">Riwayat Pesanan</h1>
            <p className="mt-1 text-sm text-[#666670]">
              Pantau status pesanan, konfirmasi ongkir, dan dokumen pengiriman perusahaan Anda.
            </p>
          </div>
          <nav className="flex items-center gap-4 text-sm font-medium">
            <Link href="/account/orders" className="text-[#B82026]">Pesanan</Link>
            <Link href="/account/rfq" className="text-[#666670] hover:text-[#1A1A1A]">Penawaran</Link>
            <Link href="/account/profile" className="text-[#666670] hover:text-[#1A1A1A]">Profil</Link>
          </nav>
        </div>

        {orders.length === 0 ? (
          <div className="mt-8 rounded-xl border border-dashed border-[#E6E6EB] bg-white px-6 py-16 text-center">
            <p className="text-base font-semibold text-[#1A1A1A]">Belum ada pesanan</p>
            <p className="mt-2 text-sm text-[#666670]">
              Mulai pemesanan pertama Anda melalui katalog produk Saga Gemilang.
            </p>
            <Link href="/catalog" className="mt-5 inline-flex h-10 items-center rounded-md bg-[#B82026] px-5 text-sm font-medium text-white hover:bg-[#8F161B]">
              Lihat Katalog
            </Link>
          </div>
        ) : (
          <div className="mt-6 overflow-x-auto rounded-xl border border-[#E6E6EB] bg-white">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E6E6EB] bg-[#F8F8FA] text-left text-xs text-[#666670]">
                  <th className="px-4 py-3 font-medium">No. Pesanan</th>
                  <th className="px-4 py-3 font-medium">Tanggal (WIB)</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                  <th className="px-4 py-3 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E6EB]">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-[#F8F8FA]">
                    <td className="px-4 py-3 font-medium">
                      <Link href={`/account/orders/${encodeURIComponent(order.orderNumber)}`} className="tabular-nums text-[#B82026] hover:underline">
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-[#666670]">
                      {formatWibDateTime(order.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap font-semibold text-[#1A1A1A]">
                      {formatIDR(order.grandTotal.toString())}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <RepeatOrderButton orderNumber={order.orderNumber} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
      <StorefrontFooter whatsappDigits={settings.whatsappNumber} />
    </div>
  );
}
