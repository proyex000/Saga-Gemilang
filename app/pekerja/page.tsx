import { requireStaff } from '@/lib/auth';
import { db } from '@/lib/db';
import { addCategory, addProduct, logout } from './actions';

export const metadata = { title: 'Halaman Pekerja', robots: { index: false } };

const FILE = <input className="field py-2" type="file" name="image" accept="image/jpeg,image/png,image/webp" aria-label="Gambar" />;

export default async function StaffPage({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  const staff = await requireStaff();
  const { pesan } = await searchParams;
  const categories = await db.category.findMany({ orderBy: { name: 'asc' } });
  return (
    <main className="wrap py-10">
      <div className="flex items-center justify-between gap-4">
        <h1 className="title">Halo, {staff.name}</h1>
        <form action={logout}><button className="btn-line">Keluar</button></form>
      </div>
      {pesan && <p role="status" className="mt-4 rounded-md border border-neutral-300 p-3 text-sm">{pesan}</p>}
      <div className="mt-8 grid gap-10 md:grid-cols-2">
        <form action={addProduct} className="grid content-start gap-3">
          <h2 className="text-lg font-bold">Tambah barang</h2>
          <input className="field" name="name" placeholder="Nama barang" aria-label="Nama barang" required maxLength={160} />
          <select className="field" name="categoryId" aria-label="Kategori" required>
            <option value="">Pilih kategori</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input className="field" name="price" type="number" min="0" placeholder="Harga (boleh kosong)" aria-label="Harga" />
          <input className="field" name="unit" placeholder="Satuan, misalnya pcs atau jerigen" aria-label="Satuan" />
          <textarea className="field h-28 py-2" name="description" placeholder="Keterangan" aria-label="Keterangan" />
          {FILE}
          <button className="btn">Simpan barang</button>
        </form>
        <form action={addCategory} className="grid content-start gap-3">
          <h2 className="text-lg font-bold">Tambah kategori</h2>
          <input className="field" name="name" placeholder="Nama kategori" aria-label="Nama kategori" required maxLength={120} />
          {FILE}
          <button className="btn">Simpan kategori</button>
          <p className="text-sm text-neutral-600">Ukuran gambar maksimal 4 MB.</p>
        </form>
      </div>
    </main>
  );
}
