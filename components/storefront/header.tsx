'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const NAV_LINKS = [
  { href: '/catalog', label: 'Katalog' },
  { href: '/solutions/hotel', label: 'Hotel' },
  { href: '/solutions/hospital', label: 'Rumah Sakit' },
  { href: '/rfq', label: 'Penawaran' },
  { href: '/about', label: 'Tentang' },
];

export function StorefrontHeader({
  isLoggedIn = false,
  cartCount = 0,
}: {
  isLoggedIn?: boolean;
  cartCount?: number;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E6E6EB] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand logo only */}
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

        {/* Zone 2: 5 concise single-line nav links */}
        <nav aria-label="Navigasi utama" className="hidden items-center gap-7 md:flex">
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

        {/* Zone 3: Primary action + compact cart */}
        <div className="hidden items-center gap-3 shrink-0 md:flex">
          <Link
            href="/cart"
            aria-label={`Keranjang belanja (${cartCount} item)`}
            className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-2.5 text-sm font-medium text-[#2E2E32] transition-colors hover:bg-[#F8F8FA] hover:text-[#1A1A1A]"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            {cartCount > 0 ? <span className="tabular-nums text-xs">{cartCount}</span> : null}
          </Link>
          <Link
            href={isLoggedIn ? '/account/orders' : '/login'}
            className="inline-flex h-10 items-center justify-center whitespace-nowrap shrink-0 rounded-md bg-[#B82026] px-4 text-sm font-medium text-white transition-colors hover:bg-[#8F161B]"
          >
            {isLoggedIn ? 'Akun Saya' : 'Masuk'}
          </Link>
        </div>

        {/* Mobile Menu Trigger */}
        <div className="flex items-center gap-2 md:hidden">
          <Link
            href="/cart"
            aria-label="Keranjang belanja"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-[#1A1A1A] hover:bg-[#F8F8FA]"
          >
            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-[#1A1A1A] hover:bg-[#F8F8FA]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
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
              <Link
                href={isLoggedIn ? '/account/orders' : '/login'}
                onClick={() => setMobileOpen(false)}
                className="mt-2 inline-flex h-11 items-center justify-center rounded-md bg-[#B82026] px-4 text-sm font-medium text-white hover:bg-[#8F161B]"
              >
                {isLoggedIn ? 'Akun Saya' : 'Masuk'}
              </Link>
            </div>
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
