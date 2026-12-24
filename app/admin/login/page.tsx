import React from 'react';
import { AdminLoginForm } from '@/components/backoffice/portal-login-forms';

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F8F8FA] px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-[#E6E6EB] bg-white p-6 sm:p-8">
        <div className="mb-6">
          <img src="/brand/saga-gemilang-logo.svg" alt="Saga Gemilang" className="h-8 w-auto" />
          <h1 className="mt-5 text-xl font-bold text-[#1A1A1A]">Portal Administrator</h1>
          <p className="mt-1 text-xs text-[#666670]">
            Akses dilindungi kata sandi dan verifikasi dua langkah (2FA) wajib.
          </p>
        </div>
        <AdminLoginForm />
      </div>
    </main>
  );
}
