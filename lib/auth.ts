import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { db } from './db';

const COOKIE = 'sg_pekerja';

function sign(value: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error('SESSION_SECRET minimal 32 karakter.');
  return createHmac('sha256', secret).update(value).digest('hex');
}

export async function startSession(staffId: string) {
  const value = `${staffId}.${Date.now() + 12 * 3600_000}`;
  (await cookies()).set(COOKIE, `${value}.${sign(value)}`, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 12 * 3600,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function requireStaff() {
  const [id, exp, sig] = ((await cookies()).get(COOKIE)?.value ?? '').split('.');
  if (sig && Number(exp) > Date.now()) {
    const expected = sign(`${id}.${exp}`);
    if (sig.length === expected.length && timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
      const staff = await db.staff.findFirst({ where: { id, isActive: true } });
      if (staff) return staff;
    }
  }
  redirect('/pekerja/masuk');
}
