import React from 'react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, Download, MessageCircle } from 'lucide-react';
import { StorefrontHeader } from '@/components/storefront/header';
import { StorefrontFooter } from '@/components/storefront/footer';
import { getSession } from '@/lib/auth';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { formatIDR } from '@/lib/domain/money';
import { formatWibDateTime } from '@/lib/domain/wib';
import { buildWhatsAppUrl, getStoreSettings } from '@/lib/settings';
import { OrderStatusBadge, SemanticStatusBadge } from '@/components/ui/status-badge';
import { SubmitClaimForm, UploadPaymentProofForm } from '@/components/buyer/order-actions';

export const dynamic = 'force-dynamic';

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const session = await getSession('BUYER');
  if (!session) redirect('/login');
  if (!isDatabaseConfigured() || !session.user.companyId) notFound();

  const { orderNumber } = await params;
  const [order, settings] = await Promise.all([
    prisma.order.findFirst({
      where: { orderNumber, companyId: session.user.companyId },
      include: {
        items: true,
        payments: { orderBy: { createdAt: 'desc' } },
        claims: { orderBy: { createdAt: 'desc' } },
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    }),
    getStoreSettings(),
  ]);

  if (!order) notFound();

  const waUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Halo Saga Gemilang, saya ingin menanyakan pesanan ${order.orderNumber}.`,
  );

  const canUploadPayment =
    order.status === 'AWAITING_PAYMENT' ||
    order.status === 'PARTIALLY_PAID' ||
    order.status === 'PAYMENT_REVIEW';

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F8FA]">
      <StorefrontHeader isLoggedIn />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <Link href="/account/orders" className="inline-flex items-center gap-1.5 text-sm text-[#666670] hover:text-[#1A1A1A]">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Riwayat Pesanan
        </Link>

        <div className="mt-5 flex flex-wrap items-start justify-between gap-4 border-b border-[#E6E6EB] pb-5">
          <div>
            <h1 className="tabular-nums text-2xl font-bold text-[#1A1A1A]">{order.orderNumber}</h1>
            <p className="mt-1 text-xs text-[#666670]">
              Dibuat {formatWibDateTime(order.createdAt)}
              {order.customerPoNumber ? ` · PO: ${order.customerPoNumber}` : ''}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <OrderStatusBadge status={order.status} />
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E6E6EB] bg-white px-3 text-xs font-medium text-[#1A1A1A] hover:bg-[#F8F8FA]"
            >
              <MessageCircle className="h-3.5 w-3.5 text-[#157347]" aria-hidden="true" />
              WhatsApp Admin
            </a>
          </div>
        </div>

        {/* Document Downloads */}
        <div className="mt-6 flex flex-wrap gap-2">
          <a href={`/api/orders/${encodeURIComponent(order.orderNumber)}/pdf?kind=PO`} className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E6E6EB] bg-white px-3 text-xs font-medium text-[#1A1A1A] hover:bg-[#F8F8FA]">
            <Download className="h-3.5 w-3.5" aria-hidden="true" /> Unduh Ringkasan PO
          </a>
          <a href={`/api/orders/${encodeURIComponent(order.orderNumber)}/pdf?kind=INVOICE`} className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E6E6EB] bg-white px-3 text-xs font-medium text-[#1A1A1A] hover:bg-[#F8F8FA]">
            <Download className="h-3.5 w-3.5" aria-hidden="true" /> Unduh Invoice
          </a>
          <a href={`/api/orders/${encodeURIComponent(order.orderNumber)}/pdf?kind=SURAT_JALAN`} className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E6E6EB] bg-white px-3 text-xs font-medium text-[#1A1A1A] hover:bg-[#F8F8FA]">
            <Download className="h-3.5 w-3.5" aria-hidden="true" /> Unduh Surat Jalan
          </a>
          {order.taxInvoiceDocKey ? (
            <a href={`/api/files/signed-url?kind=tax-invoice&id=${encodeURIComponent(order.id)}`} className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#1A1A1A] px-3 text-xs font-medium text-white hover:bg-[#2E2E32]">
              <Download className="h-3.5 w-3.5" aria-hidden="true" /> Faktur Pajak ({order.nsfpNumber ?? 'PDF'})
            </a>
          ) : null}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <div className="overflow-x-auto rounded-xl border border-[#E6E6EB] bg-white">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E6E6EB] bg-[#F8F8FA] text-left text-xs text-[#666670]">
                    <th className="px-4 py-3 font-medium">Produk</th>
                    <th className="px-4 py-3 text-right font-medium">Jumlah</th>
                    <th className="px-4 py-3 text-right font-medium">Harga</th>
                    <th className="px-4 py-3 text-right font-medium">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E6EB]">
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#1A1A1A]">{item.nameSnapshot}</p>
                        <p className="tabular-nums text-xs text-[#666670]">{item.skuSnapshot}</p>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                        {item.quantity} {item.unitSnapshot}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                        {formatIDR(item.unitPriceSnapshot.toString())}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap font-semibold">
                        {formatIDR(item.lineTotal.toString())}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {order.status === 'PENDING_CONFIRMATION' ? (
              <div className="rounded-xl border border-[#F8DFB0] bg-[#FEF6E7] p-5 text-sm text-[#B45309]">
                Unggah bukti transfer akan aktif setelah Admin mengonfirmasi biaya pengiriman final
                untuk pesanan ini.
              </div>
            ) : null}

            {canUploadPayment ? <UploadPaymentProofForm orderNumber={order.orderNumber} /> : null}

            <SubmitClaimForm orderNumber={order.orderNumber} />
          </div>

          <div className="space-y-6 lg:col-span-4">
            <div className="rounded-xl border border-[#E6E6EB] bg-white p-5">
              <h2 className="text-sm font-semibold text-[#1A1A1A]">Ringkasan Tagihan</h2>
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-[#666670]">Subtotal</dt>
                  <dd className="tabular-nums">{formatIDR(order.subtotal.toString())}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#666670]">DPP</dt>
                  <dd className="tabular-nums">{formatIDR(order.dppAmount.toString())}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#666670]">PPN ({order.taxRateSnapshot.toString()}%)</dt>
                  <dd className="tabular-nums">{formatIDR(order.taxAmount.toString())}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#666670]">Ongkos Kirim</dt>
                  <dd className="tabular-nums">
                    {order.shippingConfirmed ? formatIDR(order.shippingCost.toString()) : 'Dikonfirmasi Admin'}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-[#E6E6EB] pt-3 font-bold text-[#1A1A1A]">
                  <dt>Total Tagihan</dt>
                  <dd className="tabular-nums">{formatIDR(order.grandTotal.toString())}</dd>
                </div>
                <div className="flex justify-between text-xs text-[#157347]">
                  <dt>Terverifikasi Dibayar</dt>
                  <dd className="tabular-nums font-medium">{formatIDR(order.totalPaidVerified.toString())}</dd>
                </div>
              </dl>
            </div>

            {order.payments.length > 0 ? (
              <div className="rounded-xl border border-[#E6E6EB] bg-white p-5">
                <h2 className="text-sm font-semibold text-[#1A1A1A]">Riwayat Pembayaran</h2>
                <ul className="mt-3 space-y-3 text-xs">
                  {order.payments.map((p) => (
                    <li key={p.id} className="flex items-center justify-between border-b border-[#E6E6EB] pb-2 last:border-b-0">
                      <div>
                        <p className="tabular-nums font-semibold text-[#1A1A1A]">{formatIDR(p.amount.toString())}</p>
                        <p className="text-[#666670]">{formatWibDateTime(p.createdAt)}</p>
                      </div>
                      <SemanticStatusBadge
                        label={p.status === 'VERIFIED' ? 'Terverifikasi' : p.status === 'REJECTED' ? 'Ditolak' : 'Ditinjau'}
                        tone={p.status === 'VERIFIED' ? 'success' : p.status === 'REJECTED' ? 'danger' : 'info'}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      </main>
      <StorefrontFooter whatsappDigits={settings.whatsappNumber} />
    </div>
  );
}
