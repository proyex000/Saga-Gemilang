'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  AlertCircle,
  Banknote,
  ClipboardList,
  FileSpreadsheet,
  Inbox,
  LayoutDashboard,
  LogOut,
  Package,
  ScrollText,
  Settings,
  ShoppingCart,
  Users,
  UserCog,
} from 'lucide-react';

interface NavItem {
  href: string;
  label: string;
  iconKey: string;
}

const ICON_MAP: Record<string, React.ReactNode> = {
  dashboard: <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />,
  orders: <ShoppingCart className="h-4 w-4 shrink-0" aria-hidden="true" />,
  products: <Package className="h-4 w-4 shrink-0" aria-hidden="true" />,
  rfq: <ClipboardList className="h-4 w-4 shrink-0" aria-hidden="true" />,
  claims: <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />,
  customers: <Users className="h-4 w-4 shrink-0" aria-hidden="true" />,
  inquiries: <Inbox className="h-4 w-4 shrink-0" aria-hidden="true" />,
  finance: <Banknote className="h-4 w-4 shrink-0" aria-hidden="true" />,
  staff: <UserCog className="h-4 w-4 shrink-0" aria-hidden="true" />,
  settings: <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />,
  audit: <ScrollText className="h-4 w-4 shrink-0" aria-hidden="true" />,
  export: <FileSpreadsheet className="h-4 w-4 shrink-0" aria-hidden="true" />,
};

export function BackofficeShell({
  portalLabel,
  portalScope,
  userName,
  navItems,
  children,
}: {
  portalLabel: string;
  portalScope: 'STAFF' | 'ADMIN';
  userName: string;
  navItems: NavItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ portalScope }),
    });
    router.push(portalScope === 'ADMIN' ? '/admin/login' : '/staff/login');
    router.refresh();
  }

  return (
    <div className="flex min-h-screen bg-[#F8F8FA]">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-[#E6E6EB] bg-white lg:flex">
        <div className="flex h-16 items-center border-b border-[#E6E6EB] px-5">
          <img
            src="/brand/saga-gemilang-logo.svg"
            alt="Saga Gemilang"
            className="h-7 w-auto"
          />
        </div>
        <div className="px-5 py-3">
          <p className="text-xs font-semibold text-[#666670]">{portalLabel}</p>
        </div>
        <nav aria-label={portalLabel} className="flex-1 space-y-0.5 px-3 pb-4">
          {navItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#FDF2F2] text-[#B82026]'
                    : 'text-[#2E2E32] hover:bg-[#F8F8FA] hover:text-[#1A1A1A]'
                }`}
              >
                {ICON_MAP[item.iconKey]}
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-[#E6E6EB] p-3">
          <p className="truncate px-2 text-xs font-medium text-[#1A1A1A]">{userName}</p>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-2 flex h-9 w-full items-center gap-2 rounded-md px-2 text-xs font-medium text-[#991B1B] hover:bg-[#FEECEC]"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Keluar
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-[#E6E6EB] bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-[#1A1A1A]">{portalLabel}</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/" className="whitespace-nowrap text-xs font-medium text-[#666670] hover:text-[#1A1A1A]">
              Lihat Toko
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-8 items-center rounded-md border border-[#E6E6EB] px-3 text-xs font-medium text-[#1A1A1A] hover:bg-[#F8F8FA] lg:hidden"
            >
              Keluar
            </button>
          </div>
        </header>
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
