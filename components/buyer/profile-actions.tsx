'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

export function BuyerProfileActionsClient() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch('/api/account/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'change_password', currentPassword, newPassword }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) setErr(data.error ?? 'Gagal mengubah kata sandi.');
      else {
        setMsg(data.message ?? 'Kata sandi diubah.');
        setCurrentPassword('');
        setNewPassword('');
      }
    } catch {
      setErr('Koneksi bermasalah.');
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ portalScope: 'BUYER' }),
    });
    router.push('/');
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handlePasswordChange} className="space-y-4 rounded-xl border border-[#E6E6EB] bg-white p-6">
        <h2 className="text-base font-semibold text-[#1A1A1A]">Ganti Kata Sandi</h2>
        <input type="password" required placeholder="Kata sandi saat ini" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm" />
        <input type="password" required minLength={10} placeholder="Kata sandi baru (min. 10 karakter)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm" />
        {err ? <p className="text-xs text-[#991B1B]" role="alert">{err}</p> : null}
        {msg ? <p className="text-xs text-[#157347]">{msg}</p> : null}
        <button type="submit" disabled={loading} className="inline-flex h-10 items-center rounded-md bg-[#1A1A1A] px-5 text-sm font-medium text-white hover:bg-[#2E2E32]">
          {loading ? 'Menyimpan...' : 'Perbarui Kata Sandi'}
        </button>
      </form>

      <div className="flex justify-end">
        <button type="button" onClick={handleLogout} className="inline-flex h-10 items-center rounded-md border border-[#F8CCCC] bg-[#FEECEC] px-5 text-sm font-medium text-[#991B1B] hover:bg-[#FBD6D6]">
          Keluar dari Akun
        </button>
      </div>
    </div>
  );
}
