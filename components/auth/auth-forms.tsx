'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, Mail } from 'lucide-react';

export function BuyerLoginForm() {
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
        body: JSON.stringify({ email, password, portalScope: 'BUYER' }),
      });
      const data = (await res.json()) as {
        error?: string;
        requiresEmailVerification?: boolean;
      };
      if (!res.ok) {
        if (data.requiresEmailVerification) {
          router.push(`/verify-email?email=${encodeURIComponent(email)}`);
          return;
        }
        setError(data.error ?? 'Gagal masuk ke akun.');
      } else {
        router.push('/account/orders');
        router.refresh();
      }
    } catch {
      setError('Terjadi kendala koneksi. Silakan coba kembali.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="login-email" className="block text-sm font-medium text-[#1A1A1A]">
          Email
        </label>
        <div className="relative mt-1.5">
          <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666670]" aria-hidden="true" />
          <input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-10 w-full rounded-md border border-[#E6E6EB] bg-white pl-9 pr-3 text-sm"
            placeholder="nama@perusahaan.co.id"
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="login-password" className="block text-sm font-medium text-[#1A1A1A]">
            Kata Sandi
          </label>
          <Link href="/forgot-password" className="text-xs text-[#B82026] hover:underline">
            Lupa kata sandi?
          </Link>
        </div>
        <div className="relative mt-1.5">
          <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666670]" aria-hidden="true" />
          <input
            id="login-password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-10 w-full rounded-md border border-[#E6E6EB] bg-white pl-9 pr-3 text-sm"
          />
        </div>
      </div>

      {error ? (
        <div className="rounded-md border border-[#F8CCCC] bg-[#FEECEC] p-3 text-sm text-[#991B1B]" role="alert">
          {error}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={loading}
        className="flex h-10 w-full items-center justify-center rounded-md bg-[#B82026] text-sm font-medium text-white transition-colors hover:bg-[#8F161B] disabled:opacity-50"
      >
        {loading ? 'Memeriksa...' : 'Masuk'}
      </button>

      <p className="pt-2 text-center text-xs text-[#666670]">
        Belum memiliki akun perusahaan?{' '}
        <Link href="/register" className="font-medium text-[#B82026] hover:underline">
          Daftar sekarang
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, password, privacyAccepted }),
      });
      const data = (await res.json()) as { error?: string; email?: string };
      if (!res.ok) {
        setError(data.error ?? 'Gagal membuat akun.');
      } else {
        router.push(`/verify-email?email=${encodeURIComponent(email)}`);
      }
    } catch {
      setError('Terjadi kendala koneksi. Silakan coba kembali.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="reg-name" className="block text-sm font-medium text-[#1A1A1A]">
          Nama Lengkap PIC
        </label>
        <input
          id="reg-name"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] bg-white px-3 text-sm"
        />
      </div>
      <div>
        <label htmlFor="reg-email" className="block text-sm font-medium text-[#1A1A1A]">
          Email Perusahaan / Aktif
        </label>
        <input
          id="reg-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] bg-white px-3 text-sm"
        />
      </div>
      <div>
        <label htmlFor="reg-pass" className="block text-sm font-medium text-[#1A1A1A]">
          Kata Sandi (min. 10 karakter, huruf &amp; angka)
        </label>
        <input
          id="reg-pass"
          type="password"
          required
          minLength={10}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] bg-white px-3 text-sm"
        />
      </div>

      <label className="flex items-start gap-2.5 text-xs leading-relaxed text-[#666670]">
        <input
          type="checkbox"
          required
          checked={privacyAccepted}
          onChange={(e) => setPrivacyAccepted(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-[#E6E6EB] accent-[#B82026]"
        />
        <span>
          Saya menyetujui{' '}
          <Link href="/privacy-policy" className="text-[#B82026] underline">
            Kebijakan Privasi
          </Link>{' '}
          dan{' '}
          <Link href="/terms" className="text-[#B82026] underline">
            Syarat &amp; Ketentuan
          </Link>{' '}
          Saga Gemilang.
        </span>
      </label>

      {error ? (
        <div className="rounded-md border border-[#F8CCCC] bg-[#FEECEC] p-3 text-sm text-[#991B1B]" role="alert">
          {error}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={loading}
        className="flex h-10 w-full items-center justify-center rounded-md bg-[#B82026] text-sm font-medium text-white hover:bg-[#8F161B] disabled:opacity-50"
      >
        {loading ? 'Mendaftarkan...' : 'Daftar Akun'}
      </button>

      <p className="pt-2 text-center text-xs text-[#666670]">
        Sudah memiliki akun?{' '}
        <Link href="/login" className="font-medium text-[#B82026] hover:underline">
          Masuk di sini
        </Link>
      </p>
    </form>
  );
}

export function VerifyEmailForm({ initialEmail = '', initialToken = '' }: { initialEmail?: string; initialToken?: string }) {
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function submitVerification(payload: { token?: string; email?: string; otp?: string }) {
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Verifikasi gagal.');
      } else {
        setSuccess(data.message ?? 'Email berhasil diverifikasi.');
      }
    } catch {
      setError('Terjadi kendala koneksi.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {initialToken ? (
        <button
          type="button"
          disabled={loading}
          onClick={() => submitVerification({ token: initialToken })}
          className="flex h-10 w-full items-center justify-center rounded-md bg-[#B82026] text-sm font-medium text-white hover:bg-[#8F161B]"
        >
          {loading ? 'Memverifikasi...' : 'Konfirmasi Verifikasi Email'}
        </button>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitVerification({ email, otp });
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="ver-email" className="block text-sm font-medium text-[#1A1A1A]">
              Email
            </label>
            <input
              id="ver-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] bg-white px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="ver-otp" className="block text-sm font-medium text-[#1A1A1A]">
              Kode Verifikasi 6 Digit
            </label>
            <input
              id="ver-otp"
              required
              maxLength={6}
              inputMode="numeric"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] bg-white px-3 text-center text-lg font-semibold tracking-[0.4em] tabular-nums"
              placeholder="000000"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="flex h-10 w-full items-center justify-center rounded-md bg-[#B82026] text-sm font-medium text-white hover:bg-[#8F161B] disabled:opacity-50"
          >
            {loading ? 'Memverifikasi...' : 'Verifikasi Email'}
          </button>
        </form>
      )}
      {error ? <p className="rounded-md bg-[#FEECEC] p-3 text-sm text-[#991B1B]" role="alert">{error}</p> : null}
      {success ? (
        <div className="rounded-md bg-[#EBF7F1] p-3 text-sm text-[#157347]">
          {success}{' '}
          <Link href="/login" className="font-medium underline">
            Masuk sekarang
          </Link>
        </div>
      ) : null}
    </div>
  );
}

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) setError(data.error ?? 'Permintaan gagal.');
      else setMessage(data.message ?? 'Periksa email Anda.');
    } catch {
      setError('Terjadi kendala koneksi.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="fp-email" className="block text-sm font-medium text-[#1A1A1A]">
          Email Terdaftar
        </label>
        <input
          id="fp-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] bg-white px-3 text-sm"
        />
      </div>
      {error ? <p className="rounded-md bg-[#FEECEC] p-3 text-sm text-[#991B1B]" role="alert">{error}</p> : null}
      {message ? <p className="rounded-md bg-[#EBF7F1] p-3 text-sm text-[#157347]">{message}</p> : null}
      <button
        type="submit"
        disabled={loading}
        className="flex h-10 w-full items-center justify-center rounded-md bg-[#B82026] text-sm font-medium text-white hover:bg-[#8F161B]"
      >
        {loading ? 'Mengirim...' : 'Kirim Tautan Atur Ulang'}
      </button>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) setError(data.error ?? 'Gagal mengatur ulang kata sandi.');
      else setMessage(data.message ?? 'Kata sandi diperbarui.');
    } catch {
      setError('Terjadi kendala koneksi.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="rp-pass" className="block text-sm font-medium text-[#1A1A1A]">
          Kata Sandi Baru (min. 10 karakter)
        </label>
        <input
          id="rp-pass"
          type="password"
          required
          minLength={10}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] bg-white px-3 text-sm"
        />
      </div>
      {error ? <p className="rounded-md bg-[#FEECEC] p-3 text-sm text-[#991B1B]" role="alert">{error}</p> : null}
      {message ? (
        <div className="rounded-md bg-[#EBF7F1] p-3 text-sm text-[#157347]">
          {message}{' '}
          <Link href="/login" className="font-medium underline">
            Masuk
          </Link>
        </div>
      ) : null}
      <button
        type="submit"
        disabled={loading}
        className="flex h-10 w-full items-center justify-center rounded-md bg-[#B82026] text-sm font-medium text-white hover:bg-[#8F161B]"
      >
        {loading ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}
      </button>
    </form>
  );
}
