'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

export function OnboardingFormClient({ npwpRequired }: { npwpRequired: boolean }) {
  const router = useRouter();
  const [companyName, setCompanyName] = useState('');
  const [businessType, setBusinessType] = useState('HOTEL');
  const [picName, setPicName] = useState('');
  const [picTitle, setPicTitle] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [npwpNumber, setNpwpNumber] = useState('');
  const [nibNumber, setNibNumber] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [city, setCity] = useState('');
  const [province, setProvince] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName,
          businessType,
          picName,
          picTitle,
          whatsapp,
          npwpNumber: npwpNumber || null,
          nibNumber: nibNumber || null,
          sameAsShipping: true,
          shippingAddress: {
            label: 'Alamat Utama',
            recipientName: picName,
            phone: whatsapp,
            streetAddress,
            city,
            province,
            postalCode,
          },
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) setError(data.error ?? 'Gagal menyimpan profil perusahaan.');
      else {
        router.push('/cart');
        router.refresh();
      }
    } catch {
      setError('Terjadi kendala koneksi.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-xl border border-[#E6E6EB] bg-white p-6 sm:p-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="ob-company" className="block text-sm font-medium text-[#1A1A1A]">Nama Perusahaan / Instansi *</label>
          <input id="ob-company" required value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm" />
        </div>
        <div>
          <label htmlFor="ob-type" className="block text-sm font-medium text-[#1A1A1A]">Jenis Usaha *</label>
          <select id="ob-type" value={businessType} onChange={(e) => setBusinessType(e.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] bg-white px-3 text-sm">
            <option value="HOTEL">Hotel</option>
            <option value="RESORT_VILLA">Resort / Vila</option>
            <option value="HOSPITAL">Rumah Sakit</option>
            <option value="CLINIC">Klinik</option>
            <option value="COMMERCIAL_LAUNDRY">Commercial Laundry</option>
            <option value="OTHER">Lainnya</option>
          </select>
        </div>
        <div>
          <label htmlFor="ob-pic" className="block text-sm font-medium text-[#1A1A1A]">Nama PIC *</label>
          <input id="ob-pic" required value={picName} onChange={(e) => setPicName(e.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm" />
        </div>
        <div>
          <label htmlFor="ob-title" className="block text-sm font-medium text-[#1A1A1A]">Jabatan PIC</label>
          <input id="ob-title" value={picTitle} onChange={(e) => setPicTitle(e.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm" />
        </div>
        <div>
          <label htmlFor="ob-wa" className="block text-sm font-medium text-[#1A1A1A]">WhatsApp Aktif *</label>
          <input id="ob-wa" required value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="0812-xxxx-xxxx" className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm tabular-nums" />
        </div>
        <div>
          <label htmlFor="ob-npwp" className="block text-sm font-medium text-[#1A1A1A]">
            NPWP Perusahaan {npwpRequired ? '*' : '(Opsional)'}
          </label>
          <input id="ob-npwp" required={npwpRequired} value={npwpNumber} onChange={(e) => setNpwpNumber(e.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm tabular-nums" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="ob-nib" className="block text-sm font-medium text-[#1A1A1A]">NIB (Opsional)</label>
          <input id="ob-nib" value={nibNumber} onChange={(e) => setNibNumber(e.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm tabular-nums" />
        </div>
      </div>

      <div className="border-t border-[#E6E6EB] pt-5">
        <h2 className="text-sm font-semibold text-[#1A1A1A]">Alamat Pengiriman Utama</h2>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="ob-street" className="block text-sm font-medium text-[#1A1A1A]">Alamat Lengkap *</label>
            <textarea id="ob-street" required rows={2} value={streetAddress} onChange={(e) => setStreetAddress(e.target.value)} className="mt-1.5 w-full rounded-md border border-[#E6E6EB] p-3 text-sm" />
          </div>
          <div>
            <label htmlFor="ob-city" className="block text-sm font-medium text-[#1A1A1A]">Kota / Kabupaten *</label>
            <input id="ob-city" required value={city} onChange={(e) => setCity(e.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm" />
          </div>
          <div>
            <label htmlFor="ob-prov" className="block text-sm font-medium text-[#1A1A1A]">Provinsi *</label>
            <input id="ob-prov" required value={province} onChange={(e) => setProvince(e.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm" />
          </div>
          <div>
            <label htmlFor="ob-postal" className="block text-sm font-medium text-[#1A1A1A]">Kode Pos *</label>
            <input id="ob-postal" required value={postalCode} onChange={(e) => setPostalCode(e.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm tabular-nums" />
          </div>
        </div>
      </div>

      {error ? <p className="rounded-md bg-[#FEECEC] p-3 text-sm text-[#991B1B]" role="alert">{error}</p> : null}

      <button type="submit" disabled={loading} className="inline-flex h-11 items-center rounded-md bg-[#B82026] px-6 text-sm font-medium text-white hover:bg-[#8F161B] disabled:opacity-50">
        {loading ? 'Menyimpan...' : 'Simpan Profil Perusahaan'}
      </button>
    </form>
  );
}
