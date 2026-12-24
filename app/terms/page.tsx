import React from 'react';
import { StorefrontHeader } from '@/components/storefront/header';
import { StorefrontFooter } from '@/components/storefront/footer';
import { getStoreSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export default async function TermsPage() {
  const settings = await getStoreSettings();
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <StorefrontHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold tracking-tight text-[#1A1A1A]">Syarat &amp; Ketentuan</h1>
        <div className="mt-6 space-y-5 text-sm leading-relaxed text-[#2E2E32]">
          <p>
            Dengan menggunakan layanan pemesanan B2B Saga Gemilang, Anda setuju untuk memberikan
            informasi perusahaan dan kontak yang akurat serta mematuhi ketentuan pengadaan berikut.
          </p>
          <h2 className="pt-2 text-base font-semibold text-[#1A1A1A]">Pemesanan &amp; Ongkos Kirim</h2>
          <p>
            Pesanan yang dikirimkan akan melalui tahap konfirmasi biaya pengiriman oleh tim Saga
            Gemilang kecuali terdapat ketentuan pengiriman bebas biaya yang telah ditetapkan.
            Pembayaran hanya dilakukan setelah total tagihan akhir dikonfirmasi.
          </p>
          <h2 className="pt-2 text-base font-semibold text-[#1A1A1A]">Pembayaran &amp; Perpajakan</h2>
          <p>
            Seluruh transaksi menggunakan mata uang Rupiah (IDR). Ketentuan PPN dan penerbitan
            Faktur Pajak mengikuti status perpajakan resmi yang berlaku pada saat transaksi dibuat.
            Klaim kerusakan, kebocoran, atau kekurangan barang dapat diajukan melalui halaman detail
            pesanan disertai bukti foto.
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
