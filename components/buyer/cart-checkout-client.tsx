'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { formatIDR } from '@/lib/domain/money';

interface CartItemDto {
  productId: string;
  slug: string;
  sku: string;
  name: string;
  unit: string;
  moq: number;
  orderMultiple: number;
  stockQty: number;
  quantity: number;
  unitPrice: string;
  lineTotal: string;
}

export function CartClient({
  initialItems,
  subtotalText,
  taxText,
  shippingText,
  grandTotalText,
  taxLabel,
}: {
  initialItems: CartItemDto[];
  subtotalText: string;
  taxText: string;
  shippingText: string;
  grandTotalText: string;
  taxLabel: string;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function removeItem(productId: string) {
    setBusyId(productId);
    setError(null);
    try {
      const res = await fetch('/api/cart', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId }),
      });
      if (!res.ok) {
        const d = (await res.json()) as { error?: string };
        setError(d.error ?? 'Gagal menghapus item.');
      } else {
        router.refresh();
      }
    } catch {
      setError('Gagal menghubungi server.');
    } finally {
      setBusyId(null);
    }
  }

  if (initialItems.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#E6E6EB] bg-white px-6 py-16 text-center">
        <p className="text-base font-semibold text-[#1A1A1A]">Keranjang Anda masih kosong</p>
        <p className="mt-2 text-sm text-[#666670]">
          Tambahkan produk dari katalog untuk memulai pemesanan B2B.
        </p>
        <Link
          href="/catalog"
          className="mt-6 inline-flex h-10 items-center rounded-md bg-[#B82026] px-5 text-sm font-medium text-white hover:bg-[#8F161B]"
        >
          Jelajahi Katalog
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="space-y-3 lg:col-span-8">
        {error ? <p className="rounded-md bg-[#FEECEC] p-3 text-sm text-[#991B1B]">{error}</p> : null}
        {initialItems.map((item) => (
          <div
            key={item.productId}
            className="flex flex-col justify-between gap-4 rounded-xl border border-[#E6E6EB] bg-white p-5 sm:flex-row sm:items-center"
          >
            <div>
              <p className="tabular-nums text-xs text-[#666670]">{item.sku}</p>
              <Link href={`/catalog/${item.slug}`} className="mt-1 block text-base font-semibold text-[#1A1A1A] hover:text-[#B82026]">
                {item.name}
              </Link>
              <p className="mt-1 text-xs text-[#666670]">
                {item.quantity} {item.unit} × {formatIDR(item.unitPrice)}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <p className="tabular-nums whitespace-nowrap text-base font-bold text-[#1A1A1A]">
                {formatIDR(item.lineTotal)}
              </p>
              <button
                type="button"
                disabled={busyId === item.productId}
                onClick={() => removeItem(item.productId)}
                aria-label={`Hapus ${item.name}`}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#E6E6EB] text-[#991B1B] hover:bg-[#FEECEC]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="lg:col-span-4">
        <div className="rounded-xl border border-[#E6E6EB] bg-white p-6">
          <h2 className="text-base font-semibold text-[#1A1A1A]">Ringkasan Pesanan</h2>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-[#666670]">Subtotal</dt>
              <dd className="tabular-nums font-medium text-[#1A1A1A]">{subtotalText}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#666670]">{taxLabel}</dt>
              <dd className="tabular-nums font-medium text-[#1A1A1A]">{taxText}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#666670]">Ongkos Kirim</dt>
              <dd className="text-right text-xs font-medium text-[#B45309]">{shippingText}</dd>
            </div>
            <div className="flex justify-between border-t border-[#E6E6EB] pt-3 text-base font-bold text-[#1A1A1A]">
              <dt>Estimasi Total</dt>
              <dd className="tabular-nums">{grandTotalText}</dd>
            </div>
          </dl>
          <Link
            href="/checkout"
            className="mt-6 flex h-11 w-full items-center justify-center rounded-md bg-[#B82026] text-sm font-medium text-white hover:bg-[#8F161B]"
          >
            Lanjut ke Checkout
          </Link>
        </div>
      </div>
    </div>
  );
}

export function CheckoutFormClient({
  addresses,
  canUseTempo,
  subtotalText,
  dppText,
  taxLabel,
  taxText,
  shippingText,
  grandTotalText,
  waUrl,
}: {
  addresses: Array<{ id: string; label: string; streetAddress: string; city: string }>;
  canUseTempo: boolean;
  subtotalText: string;
  dppText: string;
  taxLabel: string;
  taxText: string;
  shippingText: string;
  grandTotalText: string;
  waUrl: string;
}) {
  const router = useRouter();
  const [addressId, setAddressId] = useState(addresses[0]?.id ?? '');
  const [customerPoNumber, setCustomerPoNumber] = useState('');
  const [requestTaxInvoice, setRequestTaxInvoice] = useState(false);
  const [paymentOption, setPaymentOption] = useState<'BANK_TRANSFER' | 'REQUEST_CONFIRMATION' | 'TEMPO'>('BANK_TRANSFER');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [idempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? `sg-chk-${crypto.randomUUID()}`
      : `sg-chk-${Date.now()}-${Math.random().toString(36).slice(2)}`,
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          addressId,
          customerPoNumber: customerPoNumber || null,
          requestTaxInvoice,
          paymentOption,
          notes: notes || null,
          idempotencyKey,
        }),
      });
      const data = (await res.json()) as { orderNumber?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Gagal membuat pesanan.');
      } else if (data.orderNumber) {
        router.push(`/account/orders/${encodeURIComponent(data.orderNumber)}`);
      }
    } catch {
      setError('Terjadi kendala koneksi. Silakan coba kembali.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="space-y-6 rounded-xl border border-[#E6E6EB] bg-white p-6 lg:col-span-7">
        <div>
          <label htmlFor="chk-addr" className="block text-sm font-medium text-[#1A1A1A]">
            Alamat Pengiriman *
          </label>
          <select
            id="chk-addr"
            required
            value={addressId}
            onChange={(e) => setAddressId(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] bg-white px-3 text-sm"
          >
            {addresses.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label} — {a.streetAddress}, {a.city}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="chk-po" className="block text-sm font-medium text-[#1A1A1A]">
            Nomor PO Perusahaan (Opsional)
          </label>
          <input
            id="chk-po"
            value={customerPoNumber}
            onChange={(e) => setCustomerPoNumber(e.target.value)}
            placeholder="Contoh: PO/HTL/2026/001"
            className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm"
          />
        </div>

        <div>
          <p className="text-sm font-medium text-[#1A1A1A]">Metode Pembayaran</p>
          <div className="mt-2 space-y-2">
            <label className="flex items-center gap-2.5 rounded-lg border border-[#E6E6EB] p-3 text-sm">
              <input
                type="radio"
                name="pay"
                checked={paymentOption === 'BANK_TRANSFER'}
                onChange={() => setPaymentOption('BANK_TRANSFER')}
                className="accent-[#B82026]"
              />
              <span>Transfer Bank (setelah ongkos kirim dikonfirmasi)</span>
            </label>
            <label className="flex items-center gap-2.5 rounded-lg border border-[#E6E6EB] p-3 text-sm">
              <input
                type="radio"
                name="pay"
                checked={paymentOption === 'REQUEST_CONFIRMATION'}
                onChange={() => setPaymentOption('REQUEST_CONFIRMATION')}
                className="accent-[#B82026]"
              />
              <span>Minta Konfirmasi Admin via WhatsApp</span>
            </label>
            {canUseTempo ? (
              <label className="flex items-center gap-2.5 rounded-lg border border-[#E6E6EB] p-3 text-sm">
                <input
                  type="radio"
                  name="pay"
                  checked={paymentOption === 'TEMPO'}
                  onChange={() => setPaymentOption('TEMPO')}
                  className="accent-[#B82026]"
                />
                <span>Pembayaran Tempo (sesuai limit kredit terverifikasi)</span>
              </label>
            ) : null}
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-sm text-[#2E2E32]">
          <input
            type="checkbox"
            checked={requestTaxInvoice}
            onChange={(e) => setRequestTaxInvoice(e.target.checked)}
            className="h-4 w-4 accent-[#B82026]"
          />
          <span>Butuh Faktur Pajak untuk pesanan ini</span>
        </label>

        <div>
          <label htmlFor="chk-notes" className="block text-sm font-medium text-[#1A1A1A]">
            Catatan Pengiriman
          </label>
          <textarea
            id="chk-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="mt-1.5 w-full rounded-md border border-[#E6E6EB] p-3 text-sm"
          />
        </div>

        {error ? (
          <p className="rounded-md bg-[#FEECEC] p-3 text-sm text-[#991B1B]" role="alert">
            {error}
          </p>
        ) : null}
      </div>

      <div className="lg:col-span-5">
        <div className="rounded-xl border border-[#E6E6EB] bg-white p-6">
          <h2 className="text-base font-semibold text-[#1A1A1A]">Rincian Tagihan</h2>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-[#666670]">Subtotal Produk</dt>
              <dd className="tabular-nums font-medium text-[#1A1A1A]">{subtotalText}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#666670]">DPP</dt>
              <dd className="tabular-nums font-medium text-[#1A1A1A]">{dppText}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#666670]">{taxLabel}</dt>
              <dd className="tabular-nums font-medium text-[#1A1A1A]">{taxText}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#666670]">Ongkos Kirim</dt>
              <dd className="text-xs font-medium text-[#B45309]">{shippingText}</dd>
            </div>
            <div className="flex justify-between border-t border-[#E6E6EB] pt-3 text-base font-bold text-[#1A1A1A]">
              <dt>Estimasi Total</dt>
              <dd className="tabular-nums">{grandTotalText}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs leading-relaxed text-[#666670]">
            Ongkos kirim final akan dikonfirmasi tim kami sebelum Anda melakukan transfer.
          </p>
          <button
            type="submit"
            disabled={loading || !addressId}
            className="mt-5 flex h-11 w-full items-center justify-center rounded-md bg-[#B82026] text-sm font-medium text-white hover:bg-[#8F161B] disabled:opacity-50"
          >
            {loading ? 'Memproses Pesanan...' : 'Buat Pesanan'}
          </button>
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 flex h-10 w-full items-center justify-center rounded-md border border-[#E6E6EB] text-sm font-medium text-[#1A1A1A] hover:bg-[#F8F8FA]"
          >
            Tanya Admin via WhatsApp
          </a>
        </div>
      </div>
    </form>
  );
}
