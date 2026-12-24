import React from 'react';
import { StorefrontHeader } from '@/components/storefront/header';
import { StorefrontFooter } from '@/components/storefront/footer';
import { RfqFormClient } from '@/components/storefront/rfq-form';
import { getStoreSettings } from '@/lib/settings';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function RfqPage() {
  const [settings, buyerSession] = await Promise.all([getStoreSettings(), getSession('BUYER')]);
  return (
    <div className="flex min-h-screen flex-col bg-[#F8F8FA]">
      <StorefrontHeader isLoggedIn={Boolean(buyerSession)} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold tracking-tight text-[#1A1A1A]">Minta Penawaran Harga</h1>
        <p className="mt-2 max-w-2xl text-sm text-[#666670]">
          Kirimkan daftar produk dan perkiraan volume kebutuhan Anda. Tidak memerlukan dokumen NPWP
          pada tahap permintaan awal.
        </p>
        <div className="mt-8">
          <RfqFormClient />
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
