import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { getStoreSettings } from '@/lib/settings';
import { BackofficeShell } from '@/components/backoffice/portal-shell';
import { ADMIN_NAV_ITEMS } from '@/lib/portal-nav';
import { AdminSettingsFormClient } from '@/components/backoffice/admin-settings-form';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const session = await getSession('ADMIN');
  if (!session) redirect('/admin/login');
  const settings = await getStoreSettings();

  return (
    <BackofficeShell portalLabel="Portal Administrator" portalScope="ADMIN" userName={session.user.fullName} navItems={ADMIN_NAV_ITEMS}>
      <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">Pengaturan Sistem &amp; Toko</h1>
      <p className="mt-1 text-sm text-[#666670]">
        Seluruh informasi perusahaan, skema pajak (PPN), rekening bank, visibilitas harga, dan aturan ongkir dikelola dari sini.
      </p>
      <div className="mt-6">
        <AdminSettingsFormClient initial={settings} />
      </div>
    </BackofficeShell>
  );
}
