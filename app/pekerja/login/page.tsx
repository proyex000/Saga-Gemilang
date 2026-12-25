import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getWorkerSession } from '@/lib/auth';
import { isDatabaseConfigured } from '@/lib/env';
import { WorkerLoginForm } from '@/components/worker/worker-login-form';

export const dynamic = 'force-dynamic';

export default async function WorkerLoginPage() {
  const session = await getWorkerSession();
  if (session) redirect('/pekerja');

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#F8F8FA] px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-[#E6E6EB] bg-white p-8 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <Image
            src="/brand/saga-gemilang-logo.svg"
            alt="Saga Gemilang Hospitality Supplier"
            width={185}
            height={37}
            priority
            className="h-9 w-auto"
          />
          <h1 className="mt-6 text-xl font-bold tracking-tight text-[#1A1A1A]">
            Masuk Akun Pekerja
          </h1>
          <p className="mt-1.5 text-sm text-[#666670]">
            Kelola barang, foto produk, dan harga yang tampil di katalog.
          </p>
        </div>

        <WorkerLoginForm databaseReady={isDatabaseConfigured()} />

        <div className="mt-6 border-t border-[#E6E6EB] pt-5 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#666670] hover:text-[#1A1A1A]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
