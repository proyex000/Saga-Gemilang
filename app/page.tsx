import Link from 'next/link';
import { Footer, Header } from '@/components/shell';
import { db } from '@/lib/db';
import { waUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const categories = await db.category.findMany({ orderBy: { name: 'asc' } }).catch(() => []);
  return (
    <>
      <Header />
      <main>
        <section className="wrap grid items-center gap-10 py-12 md:grid-cols-2">
          <div>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">Perlengkapan untuk hotel dan rumah sakit</h1>
            <p className="mt-4 max-w-md text-neutral-600">Amenities, laundry chemicals, housekeeping chemicals, dan linen. Pilih barang di katalog, lalu diskusikan harga lewat WhatsApp.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link className="btn" href="/katalog">Lihat katalog</Link>
              <a className="btn-wa" href={waUrl()} target="_blank" rel="noopener noreferrer">Diskusi harga via WhatsApp</a>
            </div>
          </div>
          <img src="/images/hero-hospitality.jpg" alt="Handuk dan linen hotel" className="aspect-[4/3] w-full rounded-lg object-cover" />
        </section>
        <section className="wrap mt-6">
          <h2 className="title">Kategori barang</h2>
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {categories.map((c) => (
              <Link key={c.id} href={`/katalog?kategori=${c.slug}`} className="group">
                {c.imageUrl
                  ? <img src={c.imageUrl} alt="" className="aspect-square w-full rounded-lg object-cover" />
                  : <div className="aspect-square rounded-lg bg-neutral-100" />}
                <h3 className="mt-2 font-semibold group-hover:text-brand">{c.name}</h3>
              </Link>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
