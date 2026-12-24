import React from 'react';
import { StorefrontHeader } from '@/components/storefront/header';
import { StorefrontFooter } from '@/components/storefront/footer';
import { getStoreSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export default async function PrivacyPolicyPage() {
  const settings = await getStoreSettings();
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <StorefrontHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold tracking-tight text-[#1A1A1A]">Kebijakan Privasi</h1>
        <div className="mt-6 space-y-5 text-sm leading-relaxed text-[#2E2E32]">
          <p>
            Saga Gemilang menghormati dan melindungi data pribadi serta informasi perusahaan Anda
            sesuai dengan ketentuan Undang-Undang Pelindungan Data Pribadi (UU PDP No. 27 Tahun
            2022) yang berlaku di Indonesia.
          </p>
          <h2 className="pt-2 text-base font-semibold text-[#1A1A1A]">Data yang Dikumpulkan</h2>
          <p>
            Kami mengumpulkan data yang diperlukan untuk memproses akun, penawaran harga, pesanan,
            pengiriman, dan perpajakan perusahaan, meliputi nama PIC, nama perusahaan, alamat email,
            nomor WhatsApp, alamat pengiriman/penagihan, serta NPWP/NIB apabila Anda menyerahkannya.
          </p>
          <h2 className="pt-2 text-base font-semibold text-[#1A1A1A]">Masa Retensi &amp; Hak Pengguna</h2>
          <p>
            Anda dapat mengajukan permintaan pembaruan atau anonimisasi data kontak pribadi melalui
            halaman Profil Akun. Sesuai kewajiban perpajakan dan pembukuan di Indonesia, dokumen
            faktur, pesanan, dan bukti pembayaran tetap disimpan selama 10 (sepuluh) tahun.
          </p>
        </div>
      </main>
      <StorefrontFooter
        whatsappDigits={settings.whatsappNumber}
        companyAddress={settings.companyAddress}
        companyEmail={settings.companyEmail}
      />
    </div>
  );
}
