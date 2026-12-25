import { NextRequest, NextResponse } from 'next/server';
import {
  attachWorkerSessionCookie,
  createWorkerSession,
  getClientIp,
  verifyCsrfOrigin,
} from '@/lib/auth';
import { handleApiError } from '@/lib/api-utils';
import { verifyPassword } from '@/lib/crypto';
import { workerLoginSchema } from '@/lib/domain/validation';
import { getSessionSecret, isDatabaseConfigured } from '@/lib/env';
import { prisma } from '@/lib/prisma';
import { checkRateLimit } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    if (!verifyCsrfOrigin(req)) {
      return NextResponse.json({ error: 'Asal permintaan tidak diizinkan.' }, { status: 403 });
    }

    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: 'Basis data belum terhubung. Silakan selesaikan konfigurasi server terlebih dahulu.' },
        { status: 503 },
      );
    }

    getSessionSecret();

    const ip = getClientIp(req);
    const rate = await checkRateLimit({
      key: `worker-login:${ip}`,
      limit: 10,
      windowSeconds: 300,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Terlalu banyak percobaan masuk. Coba lagi dalam ${rate.retryAfterSeconds} detik.` },
        { status: 429 },
      );
    }

    const body = await req.json();
    const parsed = workerLoginSchema.parse(body);
    const normalizedEmail = parsed.email.toLowerCase();

    const worker = await prisma.worker.findUnique({
      where: { email: normalizedEmail },
    });

    if (!worker || !worker.isActive) {
      return NextResponse.json({ error: 'Email atau kata sandi salah.' }, { status: 401 });
    }

    const passwordMatch = await verifyPassword(parsed.password, worker.passwordHash);
    if (!passwordMatch) {
      return NextResponse.json({ error: 'Email atau kata sandi salah.' }, { status: 401 });
    }

    const { rawToken, expiresAt } = await createWorkerSession({ workerId: worker.id, req });
    await prisma.worker.update({
      where: { id: worker.id },
      data: { lastLoginAt: new Date() },
    });

    const res = NextResponse.json(
      {
        worker: {
          id: worker.id,
          email: worker.email,
          fullName: worker.fullName,
        },
      },
      { status: 200 },
    );
    attachWorkerSessionCookie(res, rawToken, expiresAt);
    return res;
  } catch (err) {
    return handleApiError(err, 'auth-login');
  }
}
