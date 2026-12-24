import React from 'react';
import { StorefrontHeader } from '@/components/storefront/header';
import { StorefrontFooter } from '@/components/storefront/footer';
import { ResetPasswordForm } from '@/components/auth/auth-forms';

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const token = typeof sp.token === 'string' ? sp.token : '';

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F8FA]">
      <StorefrontHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-14">
        <div className="w-full max-w-md rounded-xl border border-[#E6E6EB] bg-white p-6 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">Atur Ulang Kata Sandi</h1>
          <p className="mt-1.5 text-sm text-[#666670]">
            Buat kata sandi baru minimal 10 karakter dengan kombinasi huruf dan angka.
          </p>
          <div className="mt-6">
            {token ? (
              <ResetPasswordForm token={token} />
            ) : (
              <p className="rounded-md bg-[#FEECEC] p-3 text-sm text-[#991B1B]">
                Tautan atur ulang tidak ditemukan atau tidak lengkap.
              </p>
            )}
          </div>
        </div>
      </main>
      <StorefrontFooter />
    </div>
  );
}
