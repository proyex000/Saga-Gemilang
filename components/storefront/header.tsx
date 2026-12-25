'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Menu, MessageCircle, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { buildWhatsAppUrl } from '@/lib/whatsapp';

const NAV_LINKS = [
  { href: '/', label: 'Beranda' },
  { href: '/catalog', label: 'Katalog' },
];

export function StorefrontHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const waHref = buildWhatsAppUrl(
    'Halo Saga Gemilang, saya tertarik dengan produk katalog Anda.',
  );

  return (
    <header className="sticky top-0 z-40 border-b border-[#E6E6EB] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center whitespace-nowrap" aria-label="Beranda Saga Gemilang">
          <Image
            src="/brand/saga-gemilang-logo.svg"
            alt="Saga Gemilang Hospitality Supplier"
            width={185}
            height={37}
            priority
            className="h-9 w-auto"
          />
        </Link>

        <nav aria-label="Navigasi utama" className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 text-sm font-medium text-[#2E2E32] transition-colors hover:text-[#B82026]"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center shrink-0 md:flex">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-md bg-[#B82026] px-4 text-sm font-medium text-white transition-colors hover:bg-[#8F161B]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Hubungi WhatsApp
          </a>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
          aria-expanded={mobileOpen}
          className="inline-flex h-10 w-10 items-center justify-center rounded-md text-[#1A1A1A] hover:bg-[#F8F8FA] md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen ? (
          <motion.nav
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16 }}
            aria-label="Navigasi seluler"
            className="border-t border-[#E6E6EB] bg-white px-4 pb-5 pt-3 md:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md px-3 py-2.5 text-sm font-medium text-[#2E2E32] hover:bg-[#F8F8FA] hover:text-[#B82026]"
                >
                  {link.label}
                </Link>
              ))}
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileOpen(false)}
                className="mt-2 inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#B82026] px-4 text-sm font-medium text-white hover:bg-[#8F161B]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Hubungi WhatsApp
              </a>
            </div>
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
