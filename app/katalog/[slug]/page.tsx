import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Footer, Header } from '@/components/shell';
import { db } from '@/lib/db';
import { rupiah, waUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

export default async function Detail({ params }: { params: Promise<{ slug: string }> }) {
  const p = await db.product.findUnique({ where: { slug: (await params).slug }, include: { category: true } });
  if (!p) notFound();
  return (
    <>
      <Header />
      <main className="wrap py-8">
        <Link href="/katalog" className="text-sm font-semibold text-brand">Kembali ke katalog</Link>
        <div className="mt-5 grid gap-8 md:grid-cols-2">
          {p.imageUrl
            ? <img src={p.imageUrl} alt={p.name} className="aspect-square w-full rounded-lg border border-neutral-200 object-contain" />
            : <div className="aspect-square rounded-lg bg-neutral-100" />}
          <div>
            <p className="text-sm text-neutral-600">{p.category.name}</p>
            <h1 className="title">{p.name}</h1>
            <p className="mt-3 text-xl font-bold">{p.price === null ? 'Harga via WhatsApp' : `${rupiah(p.price)}${p.unit ? ` / ${p.unit}` : ''}`}</p>
            {p.description && <p className="mt-4 whitespace-pre-line text-neutral-700">{p.description}</p>}
            <a className="btn-wa mt-6" href={waUrl(`Halo Saga Gemilang, saya mau tanya harga/pesan: ${p.name}`)} target="_blank" rel="noopener noreferrer">Pesan / diskusi harga via WA</a>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
