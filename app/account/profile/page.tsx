import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { StorefrontHeader } from '@/components/storefront/header';
import { StorefrontFooter } from '@/components/storefront/footer';
import { getSession } from '@/lib/auth';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { getStoreSettings } from '@/lib/settings';
import { BuyerProfileActionsClient } from '@/components/buyer/profile-actions';

export const dynamic = 'force-dynamic';

export default async function AccountProfilePage() {
  const session = await getSession('BUYER');
  if (!session) redirect('/login');
  const settings = await getStoreSettings();

  const company =
    isDatabaseConfigured() && session.user.companyId
      ? await prisma.companyProfile.findUnique({ where: { id: session.user.companyId } })
      : null;

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F8FA]">
      <StorefrontHeader isLoggedIn />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E6E6EB] pb-5">
          <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">Profil Perusahaan &amp; Akun</h1>
          <nav className="flex items-center gap-4 text-sm font-medium">
            <Link href="/account/orders" className="text-[#666670] hover:text-[#1A1A1A]">Pesanan</Link>
            <Link href="/account/rfq" className="text-[#666670] hover:text-[#1A1A1A]">Penawaran</Link>
            <Link href="/account/profile" className="text-[#B82026]">Profil</Link>
          </nav>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6">
          <div className="rounded-xl border border-[#E6E6EB] bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#1A1A1A]">Informasi Akun &amp; Perusahaan</h2>
              <Link href="/onboarding" className="text-xs font-medium text-[#B82026] hover:underline">
                {company ? 'Perbarui Profil B2B' : 'Lengkapi Profil B2B'}
              </Link>
            </div>
            <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[#666670]">Nama PIC</dt>
                <dd className="mt-0.5 font-medium text-[#1A1A1A]">{session.user.fullName}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#666670]">Email</dt>
                <dd className="mt-0.5 font-medium text-[#1A1A1A]">{session.user.email}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#666670]">Perusahaan</dt>
                <dd className="mt-0.5 font-medium text-[#1A1A1A]">{company?.companyName ?? 'Belum dilengkapi'}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#666670]">NPWP</dt>
                <dd className="mt-0.5 tabular-nums font-medium text-[#1A1A1A]">{company?.npwpNumber ?? '-'}</dd>
              </div>
            </dl>
          </div>

          <BuyerProfileActionsClient />
        </div>
      </main>
      <StorefrontFooter whatsappDigits={settings.whatsappNumber} />
    </div>
  );
}
