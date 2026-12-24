'use client';

import React, { useState } from 'react';

export function ContactFormClient() {
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, companyName, email, whatsapp, subject, message }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Gagal mengirim pesan.');
      } else {
        setSuccess(data.message ?? 'Pesan berhasil dikirim.');
        setName('');
        setCompanyName('');
        setEmail('');
        setWhatsapp('');
        setSubject('');
        setMessage('');
      }
    } catch {
      setError('Terjadi kendala koneksi. Silakan coba kembali.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-[#E6E6EB] bg-white p-6 sm:p-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="c-name" className="block text-sm font-medium text-[#1A1A1A]">
            Nama *
          </label>
          <input
            id="c-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm"
          />
        </div>
        <div>
          <label htmlFor="c-company" className="block text-sm font-medium text-[#1A1A1A]">
            Perusahaan / Instansi
          </label>
          <input
            id="c-company"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm"
          />
        </div>
        <div>
          <label htmlFor="c-email" className="block text-sm font-medium text-[#1A1A1A]">
            Email *
          </label>
          <input
            id="c-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm"
          />
        </div>
        <div>
          <label htmlFor="c-wa" className="block text-sm font-medium text-[#1A1A1A]">
            WhatsApp *
          </label>
          <input
            id="c-wa"
            required
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm tabular-nums"
          />
        </div>
      </div>
      <div>
        <label htmlFor="c-subject" className="block text-sm font-medium text-[#1A1A1A]">
          Subjek *
        </label>
        <input
          id="c-subject"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="mt-1.5 h-10 w-full rounded-md border border-[#E6E6EB] px-3 text-sm"
        />
      </div>
      <div>
        <label htmlFor="c-message" className="block text-sm font-medium text-[#1A1A1A]">
          Pesan *
        </label>
        <textarea
          id="c-message"
          required
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="mt-1.5 w-full rounded-md border border-[#E6E6EB] p-3 text-sm"
        />
      </div>
      {error ? (
        <p className="rounded-md border border-[#F8CCCC] bg-[#FEECEC] p-3 text-sm text-[#991B1B]" role="alert">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="rounded-md border border-[#CCEBD9] bg-[#EBF7F1] p-3 text-sm text-[#157347]">
          {success}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={loading}
        className="inline-flex h-10 items-center rounded-md bg-[#B82026] px-6 text-sm font-medium text-white hover:bg-[#8F161B] disabled:opacity-50"
      >
        {loading ? 'Mengirim...' : 'Kirim Pesan'}
      </button>
    </form>
  );
}
