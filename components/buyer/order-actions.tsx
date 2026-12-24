'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

export function RepeatOrderButton({ orderNumber }: { orderNumber: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function handleRepeat() {
    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNumber }),
      });
      const data = (await res.json()) as { message?: string; error?: string; addedCount?: number };
      if (res.ok && data.addedCount && data.addedCount > 0) {
        router.push('/cart');
      } else {
        setFeedback(data.message ?? data.error ?? 'Gagal menambahkan ulang pesanan.');
      }
    } catch {
      setFeedback('Koneksi bermasalah.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={loading}
        onClick={handleRepeat}
        className="inline-flex h-8 items-center whitespace-nowrap rounded-md border border-[#E6E6EB] bg-white px-3 text-xs font-medium text-[#1A1A1A] hover:bg-[#F8F8FA] disabled:opacity-50"
      >
        {loading ? 'Memproses...' : 'Pesan Lagi'}
      </button>
      {feedback ? <span className="text-[11px] text-[#B45309]">{feedback}</span> : null}
    </div>
  );
}

export function UploadPaymentProofForm({ orderNumber }: { orderNumber: string }) {
  const router = useRouter();
  const [amount, setAmount] = useState('');
  const [bankName, setBankName] = useState('');
  const [senderName, setSenderName] = useState('');
  const [bankReferenceNumber, setBankReferenceNumber] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!proofFile) {
      setError('Pilih berkas bukti transfer terlebih dahulu.');
      return;
    }
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const fd = new FormData();
      fd.append('amount', amount);
      fd.append('bankName', bankName);
      fd.append('senderName', senderName);
      fd.append('bankReferenceNumber', bankReferenceNumber);
      fd.append('proofFile', proofFile);

      const res = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}/payments`, {
        method: 'POST',
        body: fd,
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) setError(data.error ?? 'Gagal mengunggah bukti transfer.');
      else {
        setSuccess(data.message ?? 'Bukti transfer berhasil diunggah.');
        setAmount('');
        setBankReferenceNumber('');
        setProofFile(null);
        router.refresh();
      }
    } catch {
      setError('Terjadi kendala koneksi.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-[#E6E6EB] bg-white p-5">
      <h3 className="text-sm font-semibold text-[#1A1A1A]">Unggah Bukti Transfer / DP</h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <input required value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Nominal transfer (contoh: 1250000)" className="h-10 rounded-md border border-[#E6E6EB] px-3 text-sm tabular-nums" />
        <input value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="Nama bank pengirim" className="h-10 rounded-md border border-[#E6E6EB] px-3 text-sm" />
        <input value={senderName} onChange={(e) => setSenderName(e.target.value)} placeholder="Nama pemilik rekening" className="h-10 rounded-md border border-[#E6E6EB] px-3 text-sm" />
        <input value={bankReferenceNumber} onChange={(e) => setBankReferenceNumber(e.target.value)} placeholder="No. referensi bank (jika ada)" className="h-10 rounded-md border border-[#E6E6EB] px-3 text-sm tabular-nums" />
      </div>
      <div>
        <label htmlFor="proof-file" className="block text-xs text-[#666670]">Berkas JPG, PNG, WebP (maks. 5MB) atau PDF (maks. 10MB)</label>
        <input id="proof-file" type="file" accept=".jpg,.jpeg,.png,.webp,.pdf" onChange={(e) => setProofFile(e.target.files?.[0] ?? null)} className="mt-1 block w-full text-xs" />
      </div>
      {error ? <p className="text-xs text-[#991B1B]" role="alert">{error}</p> : null}
      {success ? <p className="text-xs text-[#157347]">{success}</p> : null}
      <button type="submit" disabled={loading} className="inline-flex h-9 items-center rounded-md bg-[#B82026] px-4 text-xs font-medium text-white hover:bg-[#8F161B] disabled:opacity-50">
        {loading ? 'Mengunggah...' : 'Kirim Bukti Pembayaran'}
      </button>
    </form>
  );
}

export function SubmitClaimForm({ orderNumber }: { orderNumber: string }) {
  const router = useRouter();
  const [type, setType] = useState('DAMAGE');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const fd = new FormData();
      fd.append('type', type);
      fd.append('description', description);
      if (photo) fd.append('photo', photo);

      const res = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}/claims`, {
        method: 'POST',
        body: fd,
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) setError(data.error ?? 'Gagal mengirim klaim.');
      else {
        setSuccess(data.message ?? 'Klaim terkirim.');
        setDescription('');
        setPhoto(null);
        router.refresh();
      }
    } catch {
      setError('Koneksi bermasalah.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-[#E6E6EB] bg-white p-5">
      <h3 className="text-sm font-semibold text-[#1A1A1A]">Laporkan Kendala Pesanan</h3>
      <select value={type} onChange={(e) => setType(e.target.value)} className="h-10 w-full rounded-md border border-[#E6E6EB] bg-white px-3 text-sm">
        <option value="DAMAGE">Barang Rusak</option>
        <option value="LEAKAGE">Kebocoran Kemasan</option>
        <option value="SHORTAGE">Jumlah Kurang</option>
        <option value="WRONG_ITEM">Salah Item</option>
        <option value="OTHER">Lainnya</option>
      </select>
      <textarea required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Jelaskan kendala secara singkat..." className="w-full rounded-md border border-[#E6E6EB] p-3 text-sm" />
      <input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} className="block w-full text-xs" />
      {error ? <p className="text-xs text-[#991B1B]" role="alert">{error}</p> : null}
      {success ? <p className="text-xs text-[#157347]">{success}</p> : null}
      <button type="submit" disabled={loading} className="inline-flex h-9 items-center rounded-md border border-[#E6E6EB] bg-[#1A1A1A] px-4 text-xs font-medium text-white hover:bg-[#2E2E32] disabled:opacity-50">
        {loading ? 'Mengirim...' : 'Kirim Laporan Kendala'}
      </button>
    </form>
  );
}
