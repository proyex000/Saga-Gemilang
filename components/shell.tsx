import Link from 'next/link';
import { waUrl, WA_DISPLAY } from '@/lib/site';

export function Header() {
  return (
    <header className="border-b border-neutral-200">
      <div className="wrap flex flex-wrap items-center justify-between gap-3 py-3">
        <Link href="/"><img src="/brand/logo.png" alt="Saga Gemilang Hospitality Supplier" className="h-11 w-auto sm:h-14" /></Link>
        <nav className="flex items-center gap-5 text-sm font-semibold">
          <Link href="/">Beranda</Link>
          <Link href="/katalog">Katalog</Link>
          <a className="btn-wa" href={waUrl()} target="_blank" rel="noopener noreferrer">WhatsApp</a>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-20 border-t-2 border-brand">
      <div className="wrap flex flex-wrap justify-between gap-3 py-8 text-sm text-neutral-600">
        <p>© {new Date().getFullYear()} Saga Gemilang, Hospitality Supplier</p>
        <a href={waUrl()} target="_blank" rel="noopener noreferrer">WhatsApp {WA_DISPLAY}</a>
      </div>
    </footer>
  );
}
