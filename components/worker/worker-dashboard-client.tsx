'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ExternalLink,
  ImagePlus,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { PRODUCT_CATEGORIES } from '@/lib/categories';
import { formatIDR } from '@/lib/domain/money';
import { SemanticStatusBadge } from '@/components/ui/status-badge';

export interface WorkerProductImage {
  id: string;
  url: string;
  altText: string;
  sortOrder: number;
}

export interface WorkerProductItem {
  id: string;
  slug: string;
  name: string;
  categorySlug: string;
  categoryName: string;
  unit: string;
  price: string;
  description: string | null;
  isActive: boolean;
  images: WorkerProductImage[];
  createdAt: string;
}

interface FormState {
  name: string;
  categorySlug: string;
  unit: string;
  price: string;
  description: string;
  isActive: boolean;
}

const EMPTY_FORM: FormState = {
  name: '',
  categorySlug: PRODUCT_CATEGORIES[0].slug,
  unit: 'pcs',
  price: '',
  description: '',
  isActive: true,
};

export function WorkerDashboardClient({
  initialProducts,
  workerName,
  storageConfigured,
}: {
  initialProducts: WorkerProductItem[];
  workerName: string;
  storageConfigured: boolean;
}) {
  const router = useRouter();
  const [products, setProducts] = useState<WorkerProductItem[]>(initialProducts);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [photoModalProductId, setPhotoModalProductId] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const filtered = products.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || p.categoryName.toLowerCase().includes(q);
  });

  const activePhotoProduct = products.find((p) => p.id === photoModalProductId) ?? null;

  function openCreateForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setSelectedFiles([]);
    setFeedback(null);
    setShowForm(true);
  }

  function openEditForm(product: WorkerProductItem) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      categorySlug: product.categorySlug,
      unit: product.unit,
      price: String(Math.round(Number(product.price))),
      description: product.description ?? '',
      isActive: product.isActive,
    });
    setSelectedFiles([]);
    setFeedback(null);
    setShowForm(true);
  }

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);

    try {
      if (editingId) {
        const res = await fetch(`/api/pekerja/products/${editingId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: form.name,
            categorySlug: form.categorySlug,
            unit: form.unit,
            price: form.price,
            description: form.description || null,
            isActive: form.isActive,
          }),
        });
        const data = (await res.json()) as { product?: WorkerProductItem; error?: string };
        if (!res.ok || !data.product) {
          setFeedback({ type: 'error', text: data.error ?? 'Gagal memperbarui barang.' });
          return;
        }
        setProducts((prev) => prev.map((p) => (p.id === editingId ? data.product! : p)));
        setShowForm(false);
        setEditingId(null);
        setFeedback({ type: 'success', text: 'Perubahan barang berhasil disimpan.' });
        return;
      }

      const fd = new FormData();
      fd.append('name', form.name);
      fd.append('categorySlug', form.categorySlug);
      fd.append('unit', form.unit);
      fd.append('price', form.price);
      fd.append('description', form.description);
      fd.append('isActive', String(form.isActive));
      for (const file of selectedFiles) {
        fd.append('photos', file);
      }

      const res = await fetch('/api/pekerja/products', {
        method: 'POST',
        body: fd,
      });
      const data = (await res.json()) as { product?: WorkerProductItem; error?: string };
      if (!res.ok || !data.product) {
        setFeedback({ type: 'error', text: data.error ?? 'Gagal menambahkan barang.' });
        return;
      }
      setProducts((prev) => [data.product!, ...prev]);
      setForm(EMPTY_FORM);
      setSelectedFiles([]);
      setShowForm(false);
      setFeedback({ type: 'success', text: 'Barang baru berhasil ditambahkan ke katalog.' });
    } catch {
      setFeedback({ type: 'error', text: 'Gagal menghubungi server. Silakan coba kembali.' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleActive(product: WorkerProductItem) {
    setFeedback(null);
    try {
      const res = await fetch(`/api/pekerja/products/${product.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !product.isActive }),
      });
      const data = (await res.json()) as { product?: WorkerProductItem; error?: string };
      if (!res.ok || !data.product) {
        setFeedback({ type: 'error', text: data.error ?? 'Gagal mengubah status barang.' });
        return;
      }
      setProducts((prev) => prev.map((p) => (p.id === product.id ? data.product! : p)));
    } catch {
      setFeedback({ type: 'error', text: 'Gagal mengubah status barang.' });
    }
  }

  async function handleDelete(id: string) {
    setFeedback(null);
    try {
      const res = await fetch(`/api/pekerja/products/${id}`, { method: 'DELETE' });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error ?? 'Gagal menghapus barang.' });
        return;
      }
      setProducts((prev) => prev.filter((p) => p.id !== id));
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', text: 'Barang berhasil dihapus dari katalog.' });
    } catch {
      setFeedback({ type: 'error', text: 'Gagal menghapus barang.' });
    }
  }

  async function handleAddPhoto(productId: string, file: File) {
    setFeedback(null);
    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append('photo', file);
      const res = await fetch(`/api/pekerja/products/${productId}/images`, {
        method: 'POST',
        body: fd,
      });
      const data = (await res.json()) as { image?: WorkerProductImage; error?: string };
      if (!res.ok || !data.image) {
        setFeedback({ type: 'error', text: data.error ?? 'Gagal mengunggah foto.' });
        return;
      }
      setProducts((prev) =>
        prev.map((p) =>
          p.id === productId ? { ...p, images: [...p.images, data.image!] } : p,
        ),
      );
      setFeedback({ type: 'success', text: 'Foto berhasil ditambahkan.' });
    } catch {
      setFeedback({ type: 'error', text: 'Gagal mengunggah foto.' });
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleDeletePhoto(productId: string, imageId: string) {
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/pekerja/products/${productId}/images?imageId=${encodeURIComponent(imageId)}`,
        { method: 'DELETE' },
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error ?? 'Gagal menghapus foto.' });
        return;
      }
      setProducts((prev) =>
        prev.map((p) =>
          p.id === productId
            ? { ...p, images: p.images.filter((img) => img.id !== imageId) }
            : p,
        ),
      );
    } catch {
      setFeedback({ type: 'error', text: 'Gagal menghapus foto.' });
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      router.push('/pekerja/login');
      router.refresh();
    }
  }

  return (
    <div className="min-h-screen bg-[#F8F8FA]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E6E6EB] bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link href="/pekerja" className="shrink-0">
              <Image
                src="/brand/saga-gemilang-logo.svg"
                alt="Saga Gemilang Hospitality Supplier"
                width={165}
                height={33}
                priority
                className="h-8 w-auto"
              />
            </Link>
            <span className="hidden border-l border-[#E6E6EB] pl-4 text-xs font-medium text-[#666670] sm:inline">
              Panel Pekerja · {workerName}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/catalog"
              target="_blank"
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#E6E6EB] bg-white px-3 text-xs font-medium text-[#1A1A1A] hover:bg-[#F8F8FA]"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Lihat Katalog</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#E6E6EB] bg-white px-3 text-xs font-medium text-[#991B1B] hover:bg-[#FEECEC] disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">Kelola Katalog Barang</h1>
            <p className="mt-1 text-sm text-[#666670]">
              Tambahkan barang, unggah foto, dan atur harga yang tampil di katalog publik.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex h-10 items-center gap-2 rounded-md bg-[#B82026] px-4 text-sm font-medium text-white transition-colors hover:bg-[#8F161B]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah Barang
          </button>
        </div>

        {!storageConfigured ? (
          <div className="mt-5 rounded-lg border border-[#F59E0B]/30 bg-[#FEF6E7] px-4 py-3 text-xs leading-relaxed text-[#B45309]">
            Penyimpanan foto belum dikonfigurasi. Anda tetap dapat menambahkan nama barang dan harga,
            tetapi unggahan foto akan aktif setelah pengaturan penyimpanan berkas dilengkapi.
          </div>
        ) : null}

        {feedback ? (
          <div
            role={feedback.type === 'error' ? 'alert' : 'status'}
            className={`mt-5 flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
              feedback.type === 'error'
                ? 'border-[#991B1B]/20 bg-[#FEECEC] text-[#991B1B]'
                : 'border-[#157347]/20 bg-[#EBF7F1] text-[#157347]'
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              aria-label="Tutup pesan"
              onClick={() => setFeedback(null)}
              className="shrink-0 opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        {/* Create / Edit Form Card */}
        {showForm ? (
          <section className="mt-6 rounded-xl border border-[#E6E6EB] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#E6E6EB] pb-4">
              <h2 className="text-base font-semibold text-[#1A1A1A]">
                {editingId ? 'Ubah Data Barang' : 'Tambah Barang Baru'}
              </h2>
              <button
                type="button"
                aria-label="Tutup formulir"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                }}
                className="rounded-md p-1 text-[#666670] hover:bg-[#F8F8FA] hover:text-[#1A1A1A]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="prod-name" className="block text-sm font-medium text-[#1A1A1A]">
                  Nama Barang
                </label>
                <input
                  id="prod-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Contoh: Dental Kit Hotel Isi 100 pcs"
                  className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm text-[#1A1A1A]"
                />
              </div>

              <div>
                <label htmlFor="prod-cat" className="block text-sm font-medium text-[#1A1A1A]">
                  Kategori
                </label>
                <select
                  id="prod-cat"
                  value={form.categorySlug}
                  onChange={(e) => setForm((f) => ({ ...f, categorySlug: e.target.value }))}
                  className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] bg-white px-3 text-sm text-[#1A1A1A]"
                >
                  {PRODUCT_CATEGORIES.map((cat) => (
                    <option key={cat.slug} value={cat.slug}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="prod-unit" className="block text-sm font-medium text-[#1A1A1A]">
                  Satuan
                </label>
                <input
                  id="prod-unit"
                  type="text"
                  required
                  value={form.unit}
                  onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                  placeholder="pcs / jerigen 5L / box / ctn"
                  className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm text-[#1A1A1A]"
                />
              </div>

              <div>
                <label htmlFor="prod-price" className="block text-sm font-medium text-[#1A1A1A]">
                  Harga Satuan (Rupiah)
                </label>
                <input
                  id="prod-price"
                  type="text"
                  inputMode="numeric"
                  required
                  value={form.price}
                  onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                  placeholder="Contoh: 150000"
                  className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm tabular-nums text-[#1A1A1A]"
                />
              </div>

              <div className="flex items-end pb-2">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#1A1A1A]">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                    className="h-4 w-4 accent-[#B82026]"
                  />
                  Tampilkan langsung di katalog
                </label>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="prod-desc" className="block text-sm font-medium text-[#1A1A1A]">
                  Deskripsi Singkat (Opsional)
                </label>
                <textarea
                  id="prod-desc"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Tulis detail singkat kemasan, isi, atau kegunaan barang..."
                  className="mt-1.5 w-full rounded-md border border-[#E6E6EB] p-3 text-sm text-[#1A1A1A]"
                />
              </div>

              {!editingId ? (
                <div className="sm:col-span-2">
                  <label htmlFor="prod-photos" className="block text-sm font-medium text-[#1A1A1A]">
                    Foto Barang (JPG, PNG, WebP · maks. 5 MB/foto, hingga 6 foto)
                  </label>
                  <input
                    id="prod-photos"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={(e) => setSelectedFiles(Array.from(e.target.files ?? []).slice(0, 6))}
                    className="mt-1.5 block w-full text-sm text-[#666670] file:mr-4 file:rounded-md file:border file:border-[#E6E6EB] file:bg-[#F8F8FA] file:px-4 file:py-2 file:text-xs file:font-medium file:text-[#1A1A1A] hover:file:bg-[#E6E6EB]/60"
                  />
                  {selectedFiles.length > 0 ? (
                    <p className="mt-1.5 text-xs text-[#666670]">
                      {selectedFiles.length} foto dipilih: {selectedFiles.map((f) => f.name).join(', ')}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="flex items-center gap-3 pt-2 sm:col-span-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-[#B82026] px-5 text-sm font-medium text-white hover:bg-[#8F161B] disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                  {editingId ? 'Simpan Perubahan' : 'Simpan Barang'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingId(null);
                  }}
                  className="inline-flex h-10 items-center rounded-md border border-[#E6E6EB] bg-white px-4 text-sm font-medium text-[#1A1A1A] hover:bg-[#F8F8FA]"
                >
                  Batal
                </button>
              </div>
            </form>
          </section>
        ) : null}

        {/* Search + Table */}
        <section className="mt-6 overflow-hidden rounded-xl border border-[#E6E6EB] bg-white">
          <div className="flex flex-col items-start justify-between gap-3 border-b border-[#E6E6EB] p-4 sm:flex-row sm:items-center">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama barang atau kategori..."
              aria-label="Cari daftar barang"
              className="h-9 w-full max-w-xs rounded-md border border-[#E6E6EB] px-3 text-sm text-[#1A1A1A] placeholder:text-[#666670]"
            />
            <p className="tabular-nums text-xs text-[#666670]">Total: {filtered.length} barang</p>
          </div>

          {filtered.length === 0 ? (
            <div className="px-6 py-16 text-center text-sm text-[#666670]">
              Belum ada barang di katalog. Klik tombol <strong>Tambah Barang</strong> untuk mulai
              mengisi katalog.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E6E6EB] bg-[#F8F8FA] text-left text-xs text-[#666670]">
                    <th className="px-4 py-3 font-medium">Barang</th>
                    <th className="px-4 py-3 font-medium">Kategori</th>
                    <th className="px-4 py-3 text-right font-medium">Harga</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E6EB]">
                  {filtered.map((item) => (
                    <tr key={item.id} className="hover:bg-[#F8F8FA]/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md border border-[#E6E6EB] bg-[#F8F8FA]">
                            {item.images[0]?.url ? (
                              <Image
                                src={item.images[0].url}
                                alt={item.name}
                                fill
                                sizes="48px"
                                referrerPolicy="no-referrer"
                                className="object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[10px] text-[#666670]">
                                Foto
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[#1A1A1A]">{item.name}</p>
                            <p className="text-xs text-[#666670]">
                              {item.images.length} foto · / {item.unit}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-xs text-[#666670]">
                        {item.categoryName}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap font-semibold text-[#1A1A1A]">
                        {formatIDR(item.price)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(item)}
                          title="Klik untuk tampilkan atau sembunyikan di katalog"
                        >
                          <SemanticStatusBadge
                            label={item.isActive ? 'Tampil' : 'Disembunyikan'}
                            tone={item.isActive ? 'success' : 'neutral'}
                          />
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPhotoModalProductId(item.id)}
                            className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E6E6EB] bg-white px-2.5 text-xs font-medium text-[#1A1A1A] hover:bg-[#F8F8FA]"
                          >
                            <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                            Foto
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditForm(item)}
                            className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E6E6EB] bg-white px-2.5 text-xs font-medium text-[#1A1A1A] hover:bg-[#F8F8FA]"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </button>
                          {confirmDeleteId === item.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleDelete(item.id)}
                                className="inline-flex h-8 items-center rounded-md bg-[#991B1B] px-2.5 text-xs font-medium text-white hover:bg-[#7F1D1D]"
                              >
                                Ya, Hapus
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="inline-flex h-8 items-center rounded-md border border-[#E6E6EB] bg-white px-2 text-xs text-[#666670]"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              aria-label={`Hapus ${item.name}`}
                              onClick={() => setConfirmDeleteId(item.id)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#E6E6EB] bg-white text-[#991B1B] hover:bg-[#FEECEC]"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Photo Manager Modal */}
        {activePhotoProduct ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-lg rounded-xl border border-[#E6E6EB] bg-white p-6 shadow-xl">
              <div className="flex items-center justify-between border-b border-[#E6E6EB] pb-3">
                <h2 className="text-base font-semibold text-[#1A1A1A]">
                  Kelola Foto: {activePhotoProduct.name}
                </h2>
                <button
                  type="button"
                  aria-label="Tutup jendela foto"
                  onClick={() => setPhotoModalProductId(null)}
                  className="rounded-md p-1 text-[#666670] hover:bg-[#F8F8FA]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3">
                {activePhotoProduct.images.map((img) => (
                  <div
                    key={img.id}
                    className="group relative aspect-square overflow-hidden rounded-lg border border-[#E6E6EB] bg-[#F8F8FA]"
                  >
                    <Image
                      src={img.url}
                      alt={img.altText}
                      fill
                      sizes="140px"
                      referrerPolicy="no-referrer"
                      className="object-cover"
                    />
                    <button
                      type="button"
                      aria-label="Hapus foto"
                      onClick={() => handleDeletePhoto(activePhotoProduct.id, img.id)}
                      className="absolute right-1.5 top-1.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#991B1B] shadow hover:bg-[#FEECEC]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                {activePhotoProduct.images.length === 0 ? (
                  <p className="col-span-3 py-6 text-center text-xs text-[#666670]">
                    Belum ada foto untuk barang ini.
                  </p>
                ) : null}
              </div>

              {activePhotoProduct.images.length < 6 ? (
                <div className="mt-5 border-t border-[#E6E6EB] pt-4">
                  <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md bg-[#B82026] px-4 text-sm font-medium text-white hover:bg-[#8F161B]">
                    {uploadingPhoto ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Upload className="h-4 w-4" aria-hidden="true" />
                    )}
                    {uploadingPhoto ? 'Mengunggah...' : 'Unggah Foto Baru'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={uploadingPhoto}
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          void handleAddPhoto(activePhotoProduct.id, file);
                          e.target.value = '';
                        }
                      }}
                    />
                  </label>
                  <p className="mt-2 text-xs text-[#666670]">
                    JPG, PNG, atau WebP · maks. 5 MB (maksimal 6 foto per barang).
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}
