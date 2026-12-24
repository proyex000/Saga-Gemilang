import React from 'react';
import Link from 'next/link';
import { StorefrontHeader } from '@/components/storefront/header';
import { StorefrontFooter } from '@/components/storefront/footer';
import { BuyerLoginForm } from '@/components/auth/auth-forms';
import { getEnv } from '@/lib/env';

export default function LoginPage() {
  const googleConfigured = Boolean(getEnv('GOOGLE_CLIENT_ID'));

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F8FA]">
      <StorefrontHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-14">
        <div className="w-full max-w-md rounded-xl border border-[#E6E6EB] bg-white p-6 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">Masuk Akun Pembeli</h1>
          <p className="mt-1.5 text-sm text-[#666670]">
            Akses keranjang, riwayat pesanan, penawaran harga, dan dokumen faktur perusahaan Anda.
          </p>
          <div className="mt-6">
            <BuyerLoginForm />
          </div>
          {googleConfigured ? (
            <div className="mt-5 border-t border-[#E6E6EB] pt-5 text-center">
              <p className="text-xs text-[#666670]">
                Opsi masuk menggunakan akun Google terverifikasi tersedia melalui integrasi Google
                OAuth pada domain produksi.
              </p>
            </div>
          ) : null}
          <div className="mt-6 border-t border-[#E6E6EB] pt-4 text-center text-xs text-[#666670]">
            Butuh bantuan?{' '}
            <Link href="/contact" className="text-[#1A1A1A] underline">
              Hubungi tim kami
            </Link>
          </div>
        </div>
      </main>
      <StorefrontFooter />
    </div>
  );
}
