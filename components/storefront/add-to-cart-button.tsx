'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';

export function AddToCartButton({
  productId,
  moq,
  orderMultiple,
  stockQty,
  unit,
  isLoggedIn,
}: {
  productId: string;
  moq: number;
  orderMultiple: number;
  stockQty: number;
  unit: string;
  isLoggedIn: boolean;
}) {
  const [qty, setQty] = useState(moq);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd() {
    if (!isLoggedIn) {
      setError('Silakan masuk ke akun pembeli terlebih dahulu untuk menambahkan ke keranjang.');
      return;
    }
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, quantity: qty }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Gagal menambahkan ke keranjang.');
      } else {
        setMessage(data.message ?? 'Berhasil ditambahkan ke keranjang.');
      }
    } catch {
      setError('Koneksi bermasalah. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm font-medium text-[#1A1A1A]" htmlFor="qty-input">
          Jumlah ({unit})
        </label>
        <input
          id="qty-input"
          type="number"
          min={moq}
          step={orderMultiple}
          max={Math.max(stockQty, moq)}
          value={qty}
          onChange={(e) => setQty(Number(e.target.value) || moq)}
          className="h-10 w-28 rounded-md border border-[#E6E6EB] bg-white px-3 text-sm tabular-nums text-[#1A1A1A]"
        />
        <button
          type="button"
          disabled={loading || stockQty <= 0}
          onClick={handleAdd}
          className="inline-flex h-10 items-center gap-2 rounded-md bg-[#B82026] px-5 text-sm font-medium text-white transition-colors hover:bg-[#8F161B] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          {loading ? 'Menambahkan...' : stockQty <= 0 ? 'Stok Habis' : 'Tambah ke Keranjang'}
        </button>
      </div>
      {error ? (
        <p className="text-xs text-[#991B1B]" role="alert">
          {error}{' '}
          {!isLoggedIn ? (
            <Link href="/login" className="underline">
              Masuk sekarang
            </Link>
          ) : null}
        </p>
      ) : null}
      {message ? (
        <p className="text-xs text-[#157347]">
          {message}{' '}
          <Link href="/cart" className="underline">
            Lihat keranjang
          </Link>
        </p>
      ) : null}
    </div>
  );
}
