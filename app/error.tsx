'use client';

import React from 'react';
import Link from 'next/link';
import { RotateCcw } from 'lucide-react';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-[70vh] items-center justify-center px-4 py-16">
      <div className="max-w-md text-center">
        <p className="text-sm font-semibold text-[#B82026]">Gangguan Sementara</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#1A1A1A]">
          Halaman tidak dapat dimuat
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#666670]">
          Terjadi kendala saat memproses permintaan Anda. Silakan coba muat ulang atau hubungi tim
          Saga Gemilang melalui WhatsApp.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-10 items-center gap-2 rounded-md bg-[#B82026] px-4 text-sm font-medium text-white hover:bg-[#8F161B]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Muat Ulang
          </button>
          <Link
            href="/"
            className="inline-flex h-10 items-center rounded-md border border-[#E6E6EB] bg-white px-4 text-sm font-medium text-[#1A1A1A] hover:bg-[#F8F8FA]"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
