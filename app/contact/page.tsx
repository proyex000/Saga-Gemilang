import React from 'react';
import { MessageCircle } from 'lucide-react';
import { StorefrontHeader } from '@/components/storefront/header';
import { StorefrontFooter } from '@/components/storefront/footer';
import { ContactFormClient } from '@/components/storefront/contact-form';
import { buildWhatsAppUrl, DEFAULT_WHATSAPP_DISPLAY, getStoreSettings } from '@/lib/settings';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function ContactPage() {
  const [settings, buyerSession] = await Promise.all([getStoreSettings(), getSession('BUYER')]);
  const waHref = buildWhatsAppUrl(
    settings.whatsappNumber,
    'Halo Saga Gemilang, saya ingin bertanya mengenai pengadaan produk.',
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F8FA]">
      <StorefrontHeader isLoggedIn={Boolean(buyerSession)} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h1 className="text-3xl font-bold tracking-tight text-[#1A1A1A]">Hubungi Kami</h1>
            <p className="mt-3 text-sm leading-relaxed text-[#666670]">
              Konsultasikan kebutuhan pengadaan rutin atau permintaan produk khusus bersama tim
              Saga Gemilang.
            </p>
            <div className="mt-8 space-y-5 border-t border-[#E6E6EB] pt-6 text-sm">
              <div>
                <p className="text-xs font-medium text-[#666670]">WhatsApp Resmi</p>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-2 font-semibold text-[#1A1A1A] hover:text-[#B82026]"
                >
                  <MessageCircle className="h-4 w-4 text-[#157347]" aria-hidden="true" />
                  <span className="tabular-nums">{DEFAULT_WHATSAPP_DISPLAY}</span>
                </a>
              </div>
              <div>
                <p className="text-xs font-medium text-[#666670]">Email</p>
                <p className="mt-1 text-[#1A1A1A]">
                  {settings.companyEmail ?? 'Dikonfirmasi Admin'}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#666670]">Alamat Kantor &amp; Gudang</p>
                <p className="mt-1 text-[#1A1A1A]">
                  {settings.companyAddress ?? 'Hubungi WhatsApp untuk informasi lokasi gudang'}
                </p>
              </div>
            </div>
          </div>
          <div className="lg:col-span-7">
            <ContactFormClient />
          </div>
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
