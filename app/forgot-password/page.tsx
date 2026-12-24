import React from 'react';
import { StorefrontHeader } from '@/components/storefront/header';
import { StorefrontFooter } from '@/components/storefront/footer';
import { ForgotPasswordForm } from '@/components/auth/auth-forms';

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8F8FA]">
      <StorefrontHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-14">
        <div className="w-full max-w-md rounded-xl border border-[#E6E6EB] bg-white p-6 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">Lupa Kata Sandi</h1>
          <p className="mt-1.5 text-sm text-[#666670]">
            Kami akan mengirimkan tautan untuk mengatur ulang kata sandi ke email terdaftar Anda.
          </p>
          <div className="mt-6">
            <ForgotPasswordForm />
          </div>
        </div>
      </main>
      <StorefrontFooter />
    </div>
  );
}
