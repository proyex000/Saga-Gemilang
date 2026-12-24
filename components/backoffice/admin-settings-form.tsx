'use client';

import React, { useState } from 'react';
import type { StoreSettings } from '@/lib/settings';

export function AdminSettingsFormClient({ initial }: { initial: StoreSettings }) {
  const [companyName, setCompanyName] = useState(initial.companyName);
  const [whatsappNumber, setWhatsappNumber] = useState(initial.whatsappNumber);
  const [companyEmail, setCompanyEmail] = useState(initial.companyEmail ?? '');
  const [companyAddress, setCompanyAddress] = useState(initial.companyAddress ?? '');
  const [companyNpwp, setCompanyNpwp] = useState(initial.companyNpwp ?? '');
  const [taxScheme, setTaxScheme] = useState(initial.taxScheme);
  const [priceVisibility, setPriceVisibility] = useState(initial.priceVisibility);
  const [npwpRequiredOnOnboarding, setNpwpRequiredOnOnboarding] = useState(initial.npwpRequiredOnOnboarding);
  const [staffMaxPriceDropPercent, setStaffMaxPriceDropPercent] = useState(initial.staffMaxPriceDropPercent);
  const [shippingPolicyNote, setShippingPolicyNote] = useState(initial.shippingPolicyNote);
  const [freeShippingMinSubtotal, setFreeShippingMinSubtotal] = useState(initial.freeShippingMinSubtotal ?? '');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName,
          whatsappNumber,
          companyEmail: companyEmail || null,
          companyAddress: companyAddress || null,
          companyNpwp: companyNpwp || null,
          taxScheme,
          priceVisibility,
          npwpRequiredOnOnboarding,
          staffMaxPriceDropPercent: Number(staffMaxPriceDropPercent),
          shippingPolicyNote,
          freeShippingMinSubtotal: freeShippingMinSubtotal.trim() || null,
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) setErr(data.error ?? 'Gagal menyimpan pengaturan.');
      else setMsg(data.message ?? 'Pengaturan disimpan.');
    } catch {
      setErr('Koneksi bermasalah.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-6 rounded-xl border border-[#E6E6EB] bg-white p-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-[#1A1A1A]">Nama Perusahaan</label>
          <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-[#1A1A1A]">Nomor WhatsApp (628xxx)</label>
          <input value={whatsappNumber} onChange={(e) => setWhatsappNumber(e.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm tabular-nums" />
        </div>
        <div>
          <label className="block text-sm font-medium text-[#1A1A1A]">Email Resmi</label>
          <input value={companyEmail} onChange={(e) => setCompanyEmail(e.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-[#1A1A1A]">NPWP Penjual</label>
          <input value={companyNpwp} onChange={(e) => setCompanyNpwp(e.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm tabular-nums" />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-sm font-medium text-[#1A1A1A]">Alamat Kantor &amp; Gudang</label>
          <textarea rows={2} value={companyAddress} onChange={(e) => setCompanyAddress(e.target.value)} className="mt-1.5 w-full rounded-md border border-[#E6E6EB] p-3 text-sm" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 border-t border-[#E6E6EB] pt-5 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-[#1A1A1A]">Skema Pajak Penjual (PPN)</label>
          <select value={taxScheme} onChange={(e) => setTaxScheme(e.target.value as StoreSettings['taxScheme'])} className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] bg-white px-3 text-sm">
            <option value="PKP_12_DPP_11_12">PKP — PPN 12% (DPP Nilai Lain 11/12 = 11% efektif)</option>
            <option value="PKP_11">PKP — PPN 11%</option>
            <option value="NON_PKP">Non-PKP (0%)</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-[#1A1A1A]">Visibilitas Harga Katalog</label>
          <select value={priceVisibility} onChange={(e) => setPriceVisibility(e.target.value as StoreSettings['priceVisibility'])} className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] bg-white px-3 text-sm">
            <option value="PUBLIC">Terlihat Publik</option>
            <option value="LOGIN_REQUIRED">Wajib Login Pembeli</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-[#1A1A1A]">Batas Maks. Penurunan Harga Staf (%)</label>
          <input type="number" min={0} max={100} value={staffMaxPriceDropPercent} onChange={(e) => setStaffMaxPriceDropPercent(Number(e.target.value))} className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm tabular-nums" />
        </div>
        <div>
          <label className="block text-sm font-medium text-[#1A1A1A]">Minimal Gratis Ongkir (IDR, opsional)</label>
          <input value={freeShippingMinSubtotal} onChange={(e) => setFreeShippingMinSubtotal(e.target.value)} placeholder="Kosongkan jika selalu konfirmasi Admin" className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm tabular-nums" />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-sm font-medium text-[#1A1A1A]">Catatan Kebijakan Pengiriman</label>
          <input value={shippingPolicyNote} onChange={(e) => setShippingPolicyNote(e.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm" />
        </div>
        <label className="flex items-center gap-2.5 text-sm sm:col-span-2">
          <input type="checkbox" checked={npwpRequiredOnOnboarding} onChange={(e) => setNpwpRequiredOnOnboarding(e.target.checked)} className="h-4 w-4 accent-[#B82026]" />
          <span>Wajibkan NPWP saat pembeli melengkapi profil perusahaan</span>
        </label>
      </div>

      {err ? <p className="rounded-md bg-[#FEECEC] p-3 text-sm text-[#991B1B]" role="alert">{err}</p> : null}
      {msg ? <p className="rounded-md bg-[#EBF7F1] p-3 text-sm text-[#157347]">{msg}</p> : null}

      <button type="submit" disabled={loading} className="inline-flex h-10 items-center rounded-md bg-[#B82026] px-6 text-sm font-medium text-white hover:bg-[#8F161B] disabled:opacity-50">
        {loading ? 'Menyimpan...' : 'Simpan Pengaturan'}
      </button>
    </form>
  );
}
