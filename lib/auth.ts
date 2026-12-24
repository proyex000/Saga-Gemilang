import { cookies, headers } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { OAuth2Client } from 'google-auth-library';
import { PortalScope, Role } from '@prisma/client';
import { prisma, assertDatabaseConfigured, isDatabaseConfigured } from './prisma';
import { generateOpaqueToken, sha256Hex } from './crypto';
import { getAdminIpAllowlist, getAppBaseUrl, getEnv, getSessionSecret, isProductionEnv } from './env';
import { checkPortalScopeAccess, hasPermission } from './domain/order-state';

const SESSION_COOKIE_NAME: Record<PortalScope, string> = {
  BUYER: 'sg_buyer_sid',
  STAFF: 'sg_staff_sid',
  ADMIN: 'sg_admin_sid',
};

const SESSION_TTL_HOURS: Record<PortalScope, number> = {
  BUYER: 24 * 7,
  STAFF: 12,
  ADMIN: 8,
};

export interface AuthSessionContext {
  sessionId: string;
  portalScope: PortalScope;
  totpVerified: boolean;
  user: {
    id: string;
    email: string;
    fullName: string;
    phone: string | null;
    role: Role;
    companyId: string | null;
    emailVerifiedAt: Date | null;
    totpEnabled: boolean;
    permissions: Record<string, boolean>;
  };
}

function parsePermissions(raw: unknown): Record<string, boolean> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, boolean> = {};
  for (const [key, val] of Object.entries(raw)) {
    if (typeof val === 'boolean') result[key] = val;
  }
  return result;
}

export function getClientIpFromRequest(req: NextRequest): string {
  const xff = req.headers.get('x-forwarded-for');
  if (xff) {
    return xff.split(',')[0].trim();
  }
  return req.headers.get('x-real-ip')?.trim() ?? 'unknown';
}

export function isAdminIpAllowed(ip: string): boolean {
  const allowlist = getAdminIpAllowlist();
  if (allowlist.length === 0) return true;
  return allowlist.includes(ip);
}

/**
 * CSRF origin check for cookie-authenticated mutations.
 */
export function verifyCsrfOrigin(req: NextRequest): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;

  const origin = req.headers.get('origin');
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  if (!origin) {
    // Allow non-browser same-origin server requests only if explicitly matching referer
    const referer = req.headers.get('referer');
    if (!referer) return false;
    try {
      const refUrl = new URL(referer);
      return Boolean(host && refUrl.host === host);
    } catch {
      return false;
    }
  }
  try {
    const originUrl = new URL(origin);
    if (host && originUrl.host === host) return true;
    const appBase = new URL(getAppBaseUrl());
    return originUrl.host === appBase.host;
  } catch {
    return false;
  }
}

export async function createDbSession(params: {
  userId: string;
  portalScope: PortalScope;
  totpVerified: boolean;
  ipAddress?: string;
  userAgent?: string;
}): Promise<{ rawToken: string; expiresAt: Date; cookieName: string }> {
  assertDatabaseConfigured();
  // Ensure SESSION_SECRET is present and valid before minting sessions
  getSessionSecret();

  const rawToken = generateOpaqueToken(32);
  const tokenHash = sha256Hex(rawToken);
  const ttlHours = SESSION_TTL_HOURS[params.portalScope];
  const expiresAt = new Date(Date.now() + ttlHours * 60 * 60 * 1000);

  await prisma.session.create({
    data: {
      tokenHash,
      userId: params.userId,
      portalScope: params.portalScope,
      totpVerified: params.totpVerified,
      ipAddress: params.ipAddress?.slice(0, 64) ?? null,
      userAgent: params.userAgent?.slice(0, 500) ?? null,
      expiresAt,
    },
  });

  return {
    rawToken,
    expiresAt,
    cookieName: SESSION_COOKIE_NAME[params.portalScope],
  };
}

export function attachSessionCookie(
  res: NextResponse,
  portalScope: PortalScope,
  rawToken: string,
  expiresAt: Date,
): void {
  res.cookies.set(SESSION_COOKIE_NAME[portalScope], rawToken, {
    httpOnly: true,
    secure: isProductionEnv(),
    sameSite: portalScope === 'BUYER' ? 'lax' : 'strict',
    path: '/',
    expires: expiresAt,
  });
}

export function clearSessionCookie(res: NextResponse, portalScope: PortalScope): void {
  res.cookies.set(SESSION_COOKIE_NAME[portalScope], '', {
    httpOnly: true,
    secure: isProductionEnv(),
    sameSite: portalScope === 'BUYER' ? 'lax' : 'strict',
    path: '/',
    maxAge: 0,
  });
}

export async function getSession(portalScope: PortalScope): Promise<AuthSessionContext | null> {
  if (!isDatabaseConfigured()) return null;

  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME[portalScope])?.value;
    if (!rawToken) return null;

    const tokenHash = sha256Hex(rawToken);
    const session = await prisma.session.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!session) return null;
    if (session.revokedAt) return null;
    if (session.expiresAt.getTime() <= Date.now()) return null;
    if (session.portalScope !== portalScope) return null;
    if (!session.user.isActive) return null;
    if (!checkPortalScopeAccess(session.user.role, portalScope)) return null;

    if (portalScope === 'ADMIN') {
      const hdrs = await headers();
      const ip = hdrs.get('x-forwarded-for')?.split(',')[0].trim() ?? hdrs.get('x-real-ip') ?? 'unknown';
      if (!isAdminIpAllowed(ip)) return null;
      if (session.user.totpEnabled && !session.totpVerified) return null;
    }

    return {
      sessionId: session.id,
      portalScope: session.portalScope,
      totpVerified: session.totpVerified,
      user: {
        id: session.user.id,
        email: session.user.email,
        fullName: session.user.fullName,
        phone: session.user.phone,
        role: session.user.role,
        companyId: session.user.companyId,
        emailVerifiedAt: session.user.emailVerifiedAt,
        totpEnabled: session.user.totpEnabled,
        permissions: parsePermissions(session.user.permissionsJson),
      },
    };
  } catch {
    return null;
  }
}

export async function revokeSessionById(sessionId: string): Promise<void> {
  if (!isDatabaseConfigured()) return;
  await prisma.session.update({
    where: { id: sessionId },
    data: { revokedAt: new Date() },
  });
}

export async function revokeAllUserSessions(userId: string): Promise<void> {
  if (!isDatabaseConfigured()) return;
  await prisma.session.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function requireApiSession(
  req: NextRequest,
  portalScope: PortalScope,
  options?: { requirePermission?: string; requireAdmin2fa?: boolean },
): Promise<{ session?: AuthSessionContext; errorResponse?: NextResponse }> {
  if (!verifyCsrfOrigin(req)) {
    return {
      errorResponse: NextResponse.json({ error: 'Permintaan tidak diizinkan.' }, { status: 403 }),
    };
  }

  if (portalScope === 'ADMIN') {
    const ip = getClientIpFromRequest(req);
    if (!isAdminIpAllowed(ip)) {
      return {
        errorResponse: NextResponse.json({ error: 'Akses ditolak.' }, { status: 403 }),
      };
    }
  }

  const session = await getSession(portalScope);
  if (!session) {
    return {
      errorResponse: NextResponse.json(
        { error: 'Silakan masuk terlebih dahulu.' },
        { status: 401 },
      ),
    };
  }

  if (
    portalScope === 'ADMIN' &&
    options?.requireAdmin2fa !== false &&
    (!session.user.totpEnabled || !session.totpVerified)
  ) {
    return {
      errorResponse: NextResponse.json(
        { error: 'Verifikasi dua langkah (2FA) wajib diselesaikan.' },
        { status: 403 },
      ),
    };
  }

  if (
    options?.requirePermission &&
    !hasPermission(session.user.role, session.user.permissions, options.requirePermission)
  ) {
    return {
      errorResponse: NextResponse.json(
        { error: 'Anda tidak memiliki akses untuk tindakan ini.' },
        { status: 403 },
      ),
    };
  }

  return { session };
}

export async function verifyGoogleIdToken(idToken: string): Promise<{
  sub: string;
  email: string;
  fullName: string;
  emailVerified: boolean;
}> {
  const clientId = getEnv('GOOGLE_CLIENT_ID');
  if (!clientId) {
    throw new Error('Masuk dengan Google belum diaktifkan.');
  }
  const client = new OAuth2Client(clientId);
  const ticket = await client.verifyIdToken({
    idToken,
    audience: clientId,
  });
  const payload = ticket.getPayload();
  if (!payload || !payload.sub || !payload.email) {
    throw new Error('Token Google tidak valid.');
  }
  return {
    sub: payload.sub,
    email: payload.email.toLowerCase().trim(),
    fullName: payload.name ?? payload.email.split('@')[0],
    emailVerified: payload.email_verified === true,
  };
}
