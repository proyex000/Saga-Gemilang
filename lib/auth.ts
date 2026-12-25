import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { generateOpaqueToken, sha256Hex } from './crypto';
import { getAppBaseUrl, getSessionSecret, isDatabaseConfigured, isProductionEnv } from './env';
import { assertDatabaseConfigured, prisma } from './prisma';

export const WORKER_SESSION_COOKIE = 'sg_worker_session';
const SESSION_TTL_HOURS = 12;

export interface ActiveWorkerSession {
  sessionId: string;
  worker: {
    id: string;
    email: string;
    fullName: string;
  };
}

export function getClientIp(req: Request | NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim().slice(0, 64);
  }
  const realIp = req.headers.get('x-real-ip');
  if (realIp) return realIp.trim().slice(0, 64);
  return 'unknown';
}

export function verifyCsrfOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  if (!origin) {
    return true;
  }
  try {
    const allowedOrigin = new URL(getAppBaseUrl()).origin;
    const reqOrigin = new URL(origin).origin;
    const hostHeader = req.headers.get('host');
    if (reqOrigin === allowedOrigin) return true;
    if (hostHeader && new URL(origin).host === hostHeader) return true;
    return false;
  } catch {
    return false;
  }
}

export async function createWorkerSession(params: {
  workerId: string;
  req: NextRequest;
}): Promise<{ rawToken: string; expiresAt: Date }> {
  assertDatabaseConfigured();
  getSessionSecret();

  const rawToken = generateOpaqueToken(32);
  const tokenHash = sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1000);

  await prisma.workerSession.create({
    data: {
      tokenHash,
      workerId: params.workerId,
      ipAddress: getClientIp(params.req),
      userAgent: (params.req.headers.get('user-agent') ?? '').slice(0, 255),
      expiresAt,
    },
  });

  return { rawToken, expiresAt };
}

export function attachWorkerSessionCookie(res: NextResponse, rawToken: string, expiresAt: Date): void {
  res.cookies.set(WORKER_SESSION_COOKIE, rawToken, {
    httpOnly: true,
    secure: isProductionEnv(),
    sameSite: 'strict',
    path: '/',
    expires: expiresAt,
  });
}

export function clearWorkerSessionCookie(res: NextResponse): void {
  res.cookies.set(WORKER_SESSION_COOKIE, '', {
    httpOnly: true,
    secure: isProductionEnv(),
    sameSite: 'strict',
    path: '/',
    maxAge: 0,
  });
}

export async function getWorkerSession(): Promise<ActiveWorkerSession | null> {
  if (!isDatabaseConfigured()) return null;
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(WORKER_SESSION_COOKIE)?.value;
  if (!rawToken || rawToken.length < 20) return null;

  const tokenHash = sha256Hex(rawToken);
  try {
    const session = await prisma.workerSession.findUnique({
      where: { tokenHash },
      include: { worker: true },
    });
    if (!session) return null;
    if (session.revokedAt) return null;
    if (session.expiresAt.getTime() <= Date.now()) return null;
    if (!session.worker.isActive) return null;

    return {
      sessionId: session.id,
      worker: {
        id: session.worker.id,
        email: session.worker.email,
        fullName: session.worker.fullName,
      },
    };
  } catch {
    return null;
  }
}

export async function revokeCurrentWorkerSession(): Promise<void> {
  if (!isDatabaseConfigured()) return;
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(WORKER_SESSION_COOKIE)?.value;
  if (!rawToken) return;
  const tokenHash = sha256Hex(rawToken);
  await prisma.workerSession.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function requireWorkerSession(): Promise<
  { session: ActiveWorkerSession; errorResponse?: undefined } | { session?: undefined; errorResponse: NextResponse }
> {
  if (!isDatabaseConfigured()) {
    return {
      errorResponse: NextResponse.json(
        { error: 'Basis data belum terhubung. Hubungi pengelola untuk konfigurasi.' },
        { status: 503 },
      ),
    };
  }
  const session = await getWorkerSession();
  if (!session) {
    return {
      errorResponse: NextResponse.json(
        { error: 'Sesi berakhir. Silakan masuk kembali.' },
        { status: 401 },
      ),
    };
  }
  return { session };
}
