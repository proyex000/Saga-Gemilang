import dns from 'node:dns/promises';
import nodemailer from 'nodemailer';
import { getEnv, isEmailConfigured, MissingSecretError, requireEnv } from './env';
import { isDisposableEmail } from './domain/validation';

/**
 * Check email format, disposable blocklist, and soft 2.5s DNS MX check.
 * Fails soft on transient DNS timeouts to avoid blocking legitimate corporate buyers.
 */
export async function validateDeliverableEmail(email: string): Promise<{
  valid: boolean;
  error?: string;
}> {
  const trimmed = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return { valid: false, error: 'Format email tidak valid.' };
  }
  if (isDisposableEmail(trimmed)) {
    return { valid: false, error: 'Gunakan email perusahaan atau pribadi yang aktif, bukan email sementara.' };
  }

  const domain = trimmed.split('@')[1];
  try {
    const mxPromise = dns.resolveMx(domain);
    const timeoutPromise = new Promise<null>((resolve) =>
      setTimeout(() => resolve(null), 2500),
    );
    const result = await Promise.race([mxPromise, timeoutPromise]);
    if (Array.isArray(result) && result.length === 0) {
      return { valid: false, error: 'Domain email tidak memiliki server surat yang aktif.' };
    }
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOTFOUND' || code === 'ENODATA') {
      return { valid: false, error: 'Domain email tidak ditemukan.' };
    }
    // Soft fallback on transient DNS timeout/error
  }

  return { valid: true };
}

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export async function sendEmail(input: SendEmailInput): Promise<void> {
  if (!isEmailConfigured()) {
    throw new MissingSecretError(
      ['EMAIL_FROM', 'EMAIL_API_KEY'],
      'Layanan pengiriman email belum dikonfigurasi oleh administrator.',
    );
  }

  const provider = (getEnv('EMAIL_PROVIDER') ?? 'resend').toLowerCase();
  const from = requireEnv('EMAIL_FROM');

  if (provider === 'smtp') {
    const host = requireEnv('SMTP_HOST');
    const port = Number(getEnv('SMTP_PORT') ?? '587');
    const secure = getEnv('SMTP_SECURE') === 'true';
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: {
        user: requireEnv('SMTP_USER'),
        pass: requireEnv('SMTP_PASS'),
      },
    });
    await transporter.sendMail({
      from,
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html,
    });
    return;
  }

  const apiKey = requireEnv('EMAIL_API_KEY');
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [input.to],
      subject: input.subject,
      html: input.html,
      text: input.text,
    }),
  });

  if (!res.ok) {
    console.error('[email] resend delivery failed with status', res.status);
    throw new Error('Gagal mengirim email saat ini. Silakan coba lagi beberapa saat.');
  }
}

export function buildVerificationEmailContent(params: {
  fullName: string;
  otp: string;
  verifyUrl: string;
}): { subject: string; html: string; text: string } {
  const safeName = params.fullName.replace(/[<>]/g, '');
  const subject = 'Verifikasi Email Akun Saga Gemilang';
  const text = `Halo ${safeName},\n\nGunakan kode verifikasi berikut: ${params.otp}\nAtau buka tautan: ${params.verifyUrl}\n\nKode berlaku selama 30 menit.`;
  const html = `
    <div style="font-family: Arial, sans-serif; color: #2E2E32; max-width: 560px; margin: 0 auto; padding: 24px;">
      <h2 style="color: #1A1A1A; margin-bottom: 12px;">Verifikasi Email Anda</h2>
      <p>Halo ${safeName},</p>
      <p>Terima kasih telah mendaftar di <strong>Saga Gemilang</strong>. Masukkan kode verifikasi 6 digit berikut:</p>
      <p style="font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #B82026; margin: 20px 0;">${params.otp}</p>
      <p>Atau klik tautan di bawah ini (berlaku 30 menit):</p>
      <p><a href="${params.verifyUrl}" style="display: inline-block; background: #B82026; color: #FFFFFF; padding: 12px 20px; border-radius: 6px; text-decoration: none;">Verifikasi Email</a></p>
    </div>
  `;
  return { subject, html, text };
}
