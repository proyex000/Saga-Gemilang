'use server';

import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import sharp from 'sharp';
import { endSession, requireStaff, startSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { verifyPassword } from '@/lib/password';

const text = (f: FormData, key: string, max: number) => String(f.get(key) ?? '').trim().slice(0, max);
const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';
const back = (message: string): never => redirect(`/pekerja?pesan=${encodeURIComponent(message)}`);

async function saveImage(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || file.size === 0) return null;
  let data: Buffer;
  try {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error();
    data = await sharp(Buffer.from(await file.arrayBuffer()))
      .rotate()
      .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    return back('Gambar gagal diproses. Pakai file JPG, PNG, atau WebP.');
  }
  const image = await db.image.create({ data: { data: new Uint8Array(data) } });
  return `/gambar/${image.id}`;
}

export async function login(f: FormData) {
  const staff = await db.staff.findUnique({ where: { email: text(f, 'email', 191).toLowerCase() } });
  const locked = staff?.lockedUntil && staff.lockedUntil > new Date();
  const ok = staff?.isActive && !locked && verifyPassword(String(f.get('password') ?? ''), staff.passwordHash);
  if (!staff || !ok) {
    if (staff && !locked) {
      const fails = staff.failedLogins + 1;
      await db.staff.update({
        where: { id: staff.id },
        data: fails >= 5
          ? { failedLogins: 0, lockedUntil: new Date(Date.now() + 15 * 60_000) }
          : { failedLogins: fails },
      });
    }
    redirect('/pekerja/masuk?gagal=1');
  }
  await db.staff.update({ where: { id: staff.id }, data: { failedLogins: 0, lockedUntil: null } });
  await startSession(staff.id);
  redirect('/pekerja');
}

export async function logout() {
  await endSession();
  redirect('/pekerja/masuk');
}

export async function addCategory(f: FormData) {
  await requireStaff();
  const name = text(f, 'name', 120);
  if (name.length < 2) back('Nama kategori minimal 2 huruf.');
  const slug = slugify(name);
  if (await db.category.findFirst({ where: { OR: [{ name }, { slug }] } })) back('Kategori itu sudah ada.');
  await db.category.create({ data: { name, slug, imageUrl: await saveImage(f.get('image')) } });
  revalidatePath('/', 'layout');
  back(`Kategori “${name}” ditambahkan.`);
}

export async function addProduct(f: FormData) {
  await requireStaff();
  const name = text(f, 'name', 160);
  const categoryId = text(f, 'categoryId', 191);
  const rawPrice = text(f, 'price', 20);
  const price = rawPrice ? Number(rawPrice) : null;
  if (name.length < 2 || !categoryId) back('Nama barang dan kategori wajib diisi.');
  if (price !== null && (!Number.isInteger(price) || price < 0 || price > 2_000_000_000)) back('Harga tidak valid.');
  await db.product.create({
    data: {
      name,
      categoryId,
      price,
      slug: `${slugify(name)}-${randomBytes(3).toString('hex')}`,
      unit: text(f, 'unit', 50) || null,
      description: text(f, 'description', 3000) || null,
      imageUrl: await saveImage(f.get('image')),
    },
  });
  revalidatePath('/', 'layout');
  back(`Barang “${name}” ditambahkan.`);
}
