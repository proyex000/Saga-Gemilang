'use client';

import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';

interface RfqDraftItem {
  itemName: string;
  unit: string;
  quantity: number;
  notes: string;
}

export function RfqFormClient() {
  const [contactName, setContactName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [businessType, setBusinessType] = useState('HOTEL');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<RfqDraftItem[]>([
    { itemName: '', unit: 'Pcs', quantity: 100, notes: '' },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successNumber, setSuccessNumber] = useState<string | null>(null);

  function addItemRow() {
    setItems((prev) => [...prev, { itemName: '', unit: 'Pcs', quantity: 10, notes: '' }]);
  }

  function removeItemRow(index: number) {
    setItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  }

  function updateItem(index: number, patch: Partial<RfqDraftItem>) {
    setItems((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessNumber(null);

    try {
      const res = await fetch('/api/rfq', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contactName,
          companyName,
          whatsapp,
          email,
          businessType,
          notes,
          items,
        }),
      });
      const data = (await res.json()) as { rfqNumber?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Gagal mengirim permintaan penawaran.');
      } else {
        setSuccessNumber(data.rfqNumber ?? 'TERKIRIM');
        setContactName('');
        setCompanyName('');
        setWhatsapp('');
        setEmail('');
        setNotes('');
        setItems([{ itemName: '', unit: 'Pcs', quantity: 100, notes: '' }]);
      }
    } catch {
      setError('Terjadi kendala koneksi. Silakan coba kembali.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border border-[#E6E6EB] bg-white p-6 sm:p-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="rfq-name" className="block text-sm font-medium text-[#1A1A1A]">
            Nama Kontak *
          </label>
          <input
            id="rfq-name"
            required
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm"
            placeholder="Nama lengkap PIC"
          />
        </div>
        <div>
          <label htmlFor="rfq-company" className="block text-sm font-medium text-[#1A1A1A]">
            Nama Perusahaan / Instansi *
          </label>
          <input
            id="rfq-company"
            required
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm"
            placeholder="Nama hotel, RS, klinik, atau laundry"
          />
        </div>
        <div>
          <label htmlFor="rfq-wa" className="block text-sm font-medium text-[#1A1A1A]">
            Nomor WhatsApp Aktif *
          </label>
          <input
            id="rfq-wa"
            required
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm tabular-nums"
            placeholder="0812-xxxx-xxxx"
          />
        </div>
        <div>
          <label htmlFor="rfq-email" className="block text-sm font-medium text-[#1A1A1A]">
            Email Perusahaan *
          </label>
          <input
            id="rfq-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm"
            placeholder="pengadaan@perusahaan.co.id"
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="rfq-type" className="block text-sm font-medium text-[#1A1A1A]">
            Jenis Usaha
          </label>
          <select
            id="rfq-type"
            value={businessType}
            onChange={(e) => setBusinessType(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] bg-white px-3 text-sm"
          >
            <option value="HOTEL">Hotel</option>
            <option value="RESORT_VILLA">Resort / Vila</option>
            <option value="HOSPITAL">Rumah Sakit</option>
            <option value="CLINIC">Klinik</option>
            <option value="COMMERCIAL_LAUNDRY">Commercial Laundry</option>
            <option value="OTHER">Lainnya</option>
          </select>
        </div>
      </div>

      <div className="border-t border-[#E6E6EB] pt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#1A1A1A]">Daftar Kebutuhan Produk</h2>
          <button
            type="button"
            onClick={addItemRow}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E6E6EB] px-3 text-xs font-medium text-[#1A1A1A] hover:bg-[#F8F8FA]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Tambah Baris
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {items.map((item, idx) => (
            <div key={idx} className="grid grid-cols-1 gap-3 rounded-lg bg-[#F8F8FA] p-3 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <input
                  required
                  aria-label={`Nama produk baris ${idx + 1}`}
                  value={item.itemName}
                  onChange={(e) => updateItem(idx, { itemName: e.target.value })}
                  placeholder="Contoh: Shampoo Bottle 30ml / Detergent 20L"
                  className="h-10 w-full rounded-md border border-[#E6E6EB] bg-white px-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <input
                  required
                  aria-label={`Satuan baris ${idx + 1}`}
                  value={item.unit}
                  onChange={(e) => updateItem(idx, { unit: e.target.value })}
                  placeholder="Satuan"
                  className="h-10 w-full rounded-md border border-[#E6E6EB] bg-white px-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <input
                  required
                  type="number"
                  min={1}
                  aria-label={`Jumlah baris ${idx + 1}`}
                  value={item.quantity}
                  onChange={(e) => updateItem(idx, { quantity: Number(e.target.value) || 1 })}
                  className="h-10 w-full rounded-md border border-[#E6E6EB] bg-white px-3 text-sm tabular-nums"
                />
              </div>
              <div className="flex items-center gap-2 sm:col-span-3">
                <input
                  aria-label={`Catatan baris ${idx + 1}`}
                  value={item.notes}
                  onChange={(e) => updateItem(idx, { notes: e.target.value })}
                  placeholder="Catatan"
                  className="h-10 w-full rounded-md border border-[#E6E6EB] bg-white px-3 text-sm"
                />
                {items.length > 1 ? (
                  <button
                    type="button"
                    aria-label={`Hapus baris ${idx + 1}`}
                    onClick={() => removeItemRow(idx)}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#E6E6EB] bg-white text-[#991B1B] hover:bg-[#FEECEC]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="rfq-notes" className="block text-sm font-medium text-[#1A1A1A]">
          Catatan Tambahan / Jadwal Kebutuhan
        </label>
        <textarea
          id="rfq-notes"
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Sebutkan kota tujuan pengiriman atau kebutuhan khusus lainnya."
          className="mt-1.5 w-full rounded-md border border-[#E6E6EB] p-3 text-sm"
        />
      </div>

      {error ? (
        <div className="rounded-md border border-[#F8CCCC] bg-[#FEECEC] p-3 text-sm text-[#991B1B]" role="alert">
          {error}
        </div>
      ) : null}

      {successNumber ? (
        <div className="rounded-md border border-[#CCEBD9] bg-[#EBF7F1] p-4 text-sm text-[#157347]">
          Permintaan penawaran berhasil dikirim dengan nomor{' '}
          <strong className="tabular-nums">{successNumber}</strong>. Tim Saga Gemilang akan segera
          menghubungi Anda.
        </div>
      ) : null}

      <button
        type="submit"
        disabled={loading}
        className="inline-flex h-11 items-center justify-center rounded-md bg-[#B82026] px-6 text-sm font-medium text-white transition-colors hover:bg-[#8F161B] disabled:opacity-50"
      >
        {loading ? 'Mengirim Permintaan...' : 'Kirim Permintaan Penawaran'}
      </button>
    </form>
  );
}
