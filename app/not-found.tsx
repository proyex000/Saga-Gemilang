import React from 'react';
import Link from 'next/link';
import { StorefrontHeader } from '@/components/storefront/header';
import { StorefrontFooter } from '@/components/storefront/footer';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <StorefrontHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-20">
        <div className="max-w-md text-center">
          <p className="tabular-nums text-sm font-semibold text-[#B82026]">404</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#1A1A1A]">
            Halaman tidak ditemukan
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#666670]">
            Tautan yang Anda tuju mungkin telah dipindahkan atau sudah tidak tersedia.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex h-10 items-center rounded-md bg-[#B82026] px-5 text-sm font-medium text-white hover:bg-[#8F161B]"
            >
              Ke Beranda
            </Link>
            <Link
              href="/catalog"
              className="inline-flex h-10 items-center rounded-md border border-[#E6E6EB] bg-white px-5 text-sm font-medium text-[#1A1A1A] hover:bg-[#F8F8FA]"
            >
              Lihat Katalog
            </Link>
          </div>
        </div>
      </main>
      <StorefrontFooter />
    </div>
  );
}
