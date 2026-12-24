import { Prisma, PrismaClient } from '@prisma/client';
import { getEnv, isDatabaseConfigured, MissingSecretError } from './env';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient(): PrismaClient {
  const url = getEnv('DATABASE_URL');
  return new PrismaClient({
    datasources: url ? { db: { url } } : undefined,
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });
}

export const prisma: PrismaClient = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export { isDatabaseConfigured };

export function assertDatabaseConfigured(): void {
  if (!isDatabaseConfigured()) {
    throw new MissingSecretError(
      ['DATABASE_URL'],
      'Basis data belum terhubung. Silakan hubungi administrator atau WhatsApp kami.',
    );
  }
}

export function isDeadlockOrConflictError(err: unknown): boolean {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    return err.code === 'P2034';
  }
  if (err instanceof Error) {
    const msg = err.message.toLowerCase();
    return msg.includes('deadlock') || msg.includes('lock wait timeout');
  }
  return false;
}

/**
 * Execute a MySQL InnoDB transaction with automatic retry up to 3x on deadlock/conflict (P2034).
 */
export async function withDeadlockRetry<T>(
  operation: () => Promise<T>,
  maxAttempts = 3,
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await operation();
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts && isDeadlockOrConflictError(err)) {
        const delayMs = 40 * attempt + Math.floor(Math.random() * 50);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}
