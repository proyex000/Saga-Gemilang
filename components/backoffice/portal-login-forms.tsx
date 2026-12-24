'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Mail, ShieldCheck } from 'lucide-react';

export function StaffLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, portalScope: 'STAFF' }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) setError(data.error ?? 'Email atau kata sandi tidak sesuai.');
      else {
        router.push('/staff/dashboard');
        router.refresh();
      }
    } catch {
      setError('Terjadi kendala koneksi.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="staff-email" className="block text-sm font-medium text-[#1A1A1A]">
          Email Staf
        </label>
        <div className="relative mt-1.5">
          <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666670]" aria-hidden="true" />
          <input id="staff-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="h-10 w-full rounded-md border border-[#E6E6EB] bg-white pl-9 pr-3 text-sm" />
        </div>
      </div>
      <div>
        <label htmlFor="staff-pass" className="block text-sm font-medium text-[#1A1A1A]">
          Kata Sandi
        </label>
        <div className="relative mt-1.5">
          <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666670]" aria-hidden="true" />
          <input id="staff-pass" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="h-10 w-full rounded-md border border-[#E6E6EB] bg-white pl-9 pr-3 text-sm" />
        </div>
      </div>
      {error ? <p className="rounded-md bg-[#FEECEC] p-3 text-sm text-[#991B1B]" role="alert">{error}</p> : null}
      <button type="submit" disabled={loading} className="flex h-10 w-full items-center justify-center rounded-md bg-[#1A1A1A] text-sm font-medium text-white hover:bg-[#2E2E32] disabled:opacity-50">
        {loading ? 'Memeriksa...' : 'Masuk ke Portal Staf'}
      </button>
    </form>
  );
}

export function AdminLoginForm() {
  const router = useRouter();
  const [step, setStep] = useState<'credentials' | 'totp-setup' | 'totp-verify' | 'recovery'>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [manualKey, setManualKey] = useState<string | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCredentials(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, portalScope: 'ADMIN' }),
      });
      const data = (await res.json()) as {
        error?: string;
        requiresTotpSetup?: boolean;
        requiresTotpVerify?: boolean;
      };
      if (!res.ok) {
        setError(data.error ?? 'Email atau kata sandi tidak sesuai.');
        return;
      }
      if (data.requiresTotpSetup) {
        const setupRes = await fetch('/api/auth/admin/totp/setup', { method: 'POST' });
        const setupData = (await setupRes.json()) as { qrDataUrl?: string; manualKey?: string; error?: string };
        if (!setupRes.ok) {
          setError(setupData.error ?? 'Gagal menyiapkan autentikasi dua langkah.');
          return;
        }
        setQrDataUrl(setupData.qrDataUrl ?? null);
        setManualKey(setupData.manualKey ?? null);
        setStep('totp-setup');
      } else if (data.requiresTotpVerify) {
        setStep('totp-verify');
      } else {
        router.push('/admin/dashboard');
        router.refresh();
      }
    } catch {
      setError('Terjadi kendala koneksi.');
    } finally {
      setLoading(false);
    }
  }

  async function handleTotpVerify(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/admin/totp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: totpCode }),
      });
      const data = (await res.json()) as { error?: string; recoveryCodes?: string[] };
      if (!res.ok) {
        setError(data.error ?? 'Kode verifikasi 2FA tidak valid.');
        return;
      }
      if (data.recoveryCodes && data.recoveryCodes.length > 0) {
        setRecoveryCodes(data.recoveryCodes);
        setStep('recovery');
      } else {
        router.push('/admin/dashboard');
        router.refresh();
      }
    } catch {
      setError('Terjadi kendala koneksi.');
    } finally {
      setLoading(false);
    }
  }

  if (step === 'recovery') {
    return (
      <div className="space-y-4">
        <p className="text-sm font-medium text-[#157347]">
          Autentikasi dua langkah aktif. Simpan kode pemulihan berikut di tempat aman (hanya tampil satu kali):
        </p>
        <div className="grid grid-cols-2 gap-2 rounded-lg border border-[#E6E6EB] bg-[#F8F8FA] p-4 font-mono text-xs tabular-nums">
          {recoveryCodes.map((code) => (
            <div key={code} className="text-center font-semibold text-[#1A1A1A]">{code}</div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            router.push('/admin/dashboard');
            router.refresh();
          }}
          className="flex h-10 w-full items-center justify-center rounded-md bg-[#B82026] text-sm font-medium text-white hover:bg-[#8F161B]"
        >
          Lanjutkan ke Dashboard Admin
        </button>
      </div>
    );
  }

  if (step === 'totp-setup' || step === 'totp-verify') {
    return (
      <form onSubmit={handleTotpVerify} className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#1A1A1A]">
          <ShieldCheck className="h-4 w-4 text-[#B82026]" aria-hidden="true" />
          <span>{step === 'totp-setup' ? 'Aktivasi Wajib 2FA' : 'Verifikasi 2FA'}</span>
        </div>
        {step === 'totp-setup' && qrDataUrl ? (
          <div className="space-y-2 rounded-lg border border-[#E6E6EB] bg-[#F8F8FA] p-4 text-center">
            <img src={qrDataUrl} alt="Kode QR Autentikator" className="mx-auto h-44 w-44 rounded bg-white p-2" />
            {manualKey ? <p className="break-all font-mono text-[11px] text-[#666670]">{manualKey}</p> : null}
          </div>
        ) : null}
        <div>
          <label htmlFor="admin-totp" className="block text-sm font-medium text-[#1A1A1A]">
            Kode Autentikator (6 digit) atau Kode Pemulihan
          </label>
          <input
            id="admin-totp"
            required
            value={totpCode}
            onChange={(e) => setTotpCode(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] bg-white px-3 text-center font-mono text-base tracking-widest tabular-nums"
          />
        </div>
        {error ? <p className="rounded-md bg-[#FEECEC] p-3 text-sm text-[#991B1B]" role="alert">{error}</p> : null}
        <button type="submit" disabled={loading} className="flex h-10 w-full items-center justify-center rounded-md bg-[#B82026] text-sm font-medium text-white hover:bg-[#8F161B] disabled:opacity-50">
          {loading ? 'Memverifikasi...' : 'Verifikasi & Masuk'}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleCredentials} className="space-y-4">
      <div>
        <label htmlFor="admin-email" className="block text-sm font-medium text-[#1A1A1A]">
          Email Administrator
        </label>
        <input id="admin-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] bg-white px-3 text-sm" />
      </div>
      <div>
        <label htmlFor="admin-pass" className="block text-sm font-medium text-[#1A1A1A]">
          Kata Sandi
        </label>
        <input id="admin-pass" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] bg-white px-3 text-sm" />
      </div>
      {error ? <p className="rounded-md bg-[#FEECEC] p-3 text-sm text-[#991B1B]" role="alert">{error}</p> : null}
      <button type="submit" disabled={loading} className="flex h-10 w-full items-center justify-center rounded-md bg-[#B82026] text-sm font-medium text-white hover:bg-[#8F161B] disabled:opacity-50">
        {loading ? 'Memeriksa...' : 'Lanjut ke Verifikasi 2FA'}
      </button>
    </form>
  );
}
