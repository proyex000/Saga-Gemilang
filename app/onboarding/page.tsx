import React from 'react';
import { redirect } from 'next/navigation';
import { StorefrontHeader } from '@/components/storefront/header';
import { StorefrontFooter } from '@/components/storefront/footer';
import { getSession } from '@/lib/auth';
import { getStoreSettings } from '@/lib/settings';
import { OnboardingFormClient } from '@/components/buyer/onboarding-form';

export const dynamic = 'force-dynamic';

export default async function OnboardingPage() {
  const session = await getSession('BUYER');
  if (!session) redirect('/login');
  const settings = await getStoreSettings();

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F8FA]">
      <StorefrontHeader isLoggedIn />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold tracking-tight text-[#1A1A1A]">Lengkapi Profil Perusahaan</h1>
        <p className="mt-2 text-sm text-[#666670]">
          Informasi ini diperlukan untuk penerbitan pesanan, pengiriman barang, dan dokumen faktur
          resmi perusahaan Anda.
        </p>
        <div className="mt-8">
          <OnboardingFormClient npwpRequired={settings.npwpRequiredOnOnboarding} />
        </div>
      </main>
      <StorefrontFooter whatsappDigits={settings.whatsappNumber} />
    </div>
  );
}
