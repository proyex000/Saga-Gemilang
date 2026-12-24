import Link from 'next/link';
import { Footer, Header } from '@/components/shell';
import { db } from '@/lib/db';
import { rupiah, waUrl } from '@/lib/site';

export const metadata = { title: 'Katalog' };
export const dynamic = 'force-dynamic';

const SIZE = 12;

export default async function Catalog({ searchParams }: { searchParams: Promise<{ q?: string; kategori?: string; hal?: string }> }) {
  const { q = '', kategori = '', hal } = await searchParams;
  const page = Math.max(1, Math.floor(Number(hal)) || 1);
  const where = {
    ...(q ? { name: { contains: q } } : {}),
    ...(kategori ? { category: { slug: kategori } } : {}),
  };
  const [categories, products, total] = await Promise.all([
    db.category.findMany({ orderBy: { name: 'asc' } }),
    db.product.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * SIZE, take: SIZE }),
    db.product.count({ where }),
  ]);
  const link = (n: number) => `/katalog?${new URLSearchParams({ q, kategori, hal: String(n) })}`;
  return (
    <>
      <Header />
      <main className="wrap py-10">
        <h1 className="title">Katalog</h1>
        <form className="mt-5 grid gap-3 sm:grid-cols-[1fr_16rem_auto]">
          <input className="field" type="search" name="q" defaultValue={q} placeholder="Cari nama barang" aria-label="Cari nama barang" />
          <select key={kategori} className="field" name="kategori" defaultValue={kategori} aria-label="Kategori">
            <option value="">Semua kategori</option>
            {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
          </select>
          <button className="btn">Cari</button>
        </form>
        {products.length === 0 && (
          <p className="mt-10 text-neutral-600">
            Belum ada barang di sini. <a className="font-semibold text-brand underline" href={waUrl()}>Tanyakan lewat WhatsApp</a>.
          </p>
        )}
        <div className="mt-8 grid grid-cols-2 gap-5 lg:grid-cols-4">
          {products.map((p) => (
            <article key={p.id} className="flex flex-col">
              <Link href={`/katalog/${p.slug}`} className="group">
                {p.imageUrl
                  ? <img src={p.imageUrl} alt={p.name} className="aspect-square w-full rounded-lg border border-neutral-200 object-contain" />
                  : <div className="aspect-square rounded-lg bg-neutral-100" />}
                <h2 className="mt-2 font-semibold group-hover:text-brand">{p.name}</h2>
              </Link>
              <p className="mb-3 text-sm text-neutral-600">{p.price === null ? 'Harga via WhatsApp' : `${rupiah(p.price)}${p.unit ? ` / ${p.unit}` : ''}`}</p>
              <a className="btn-wa mt-auto text-sm" href={waUrl(`Halo Saga Gemilang, saya mau tanya harga/pesan: ${p.name}`)} target="_blank" rel="noopener noreferrer">Pesan via WA</a>
            </article>
          ))}
        </div>
        {total > SIZE && (
          <nav aria-label="Halaman" className="mt-8 flex flex-wrap justify-center gap-2">
            {Array.from({ length: Math.ceil(total / SIZE) }, (_, i) => (
              <Link key={i} href={link(i + 1)} className={i + 1 === page ? 'btn' : 'btn-line'}>{i + 1}</Link>
            ))}
          </nav>
        )}
      </main>
      <Footer />
    </>
  );
}
