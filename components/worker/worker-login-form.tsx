'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, LogIn } from 'lucide-react';

export function WorkerLoginForm({ databaseReady }: { databaseReady: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Gagal masuk. Periksa kembali email dan kata sandi Anda.');
        return;
      }
      router.push('/pekerja');
      router.refresh();
    } catch {
      setError('Tidak dapat terhubung ke server. Silakan coba kembali.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      {!databaseReady ? (
        <div className="rounded-lg border border-[#F59E0B]/30 bg-[#FEF6E7] px-4 py-3 text-xs leading-relaxed text-[#B45309]">
          Basis data belum terhubung. Selesaikan konfigurasi terlebih dahulu agar akun pekerja dapat
          masuk dan mengelola barang.
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-[#991B1B]/20 bg-[#FEECEC] px-4 py-3 text-xs leading-relaxed text-[#991B1B]"
        >
          {error}
        </div>
      ) : null}

      <div>
        <label htmlFor="worker-email" className="block text-sm font-medium text-[#1A1A1A]">
          Email Pekerja
        </label>
        <input
          id="worker-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="pekerja@perusahaan.com"
          className="mt-1.5 h-11 w-full rounded-md border border-[#E6E6EB] bg-white px-3 text-sm text-[#1A1A1A] placeholder:text-[#666670]"
        />
      </div>

      <div>
        <label htmlFor="worker-password" className="block text-sm font-medium text-[#1A1A1A]">
          Kata Sandi
        </label>
        <input
          id="worker-password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Masukkan kata sandi"
          className="mt-1.5 h-11 w-full rounded-md border border-[#E6E6EB] bg-white px-3 text-sm text-[#1A1A1A] placeholder:text-[#666670]"
        />
      </div>

      <button
        type="submit"
        disabled={loading || !databaseReady}
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#B82026] px-4 text-sm font-medium text-white transition-colors hover:bg-[#8F161B] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <LogIn className="h-4 w-4" aria-hidden="true" />
        )}
        {loading ? 'Memproses...' : 'Masuk ke Panel Pekerja'}
      </button>
    </form>
  );
}
