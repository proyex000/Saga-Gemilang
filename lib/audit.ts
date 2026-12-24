import type { Prisma } from '@prisma/client';
import { prisma } from './prisma';

export interface WriteAuditLogInput {
  actorUserId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  ipAddress?: string | null;
  before?: unknown;
  after?: unknown;
}

const REDACTED_KEYS = new Set([
  'password',
  'passwordHash',
  'totpSecret',
  'totpSecretEncrypted',
  'tokenHash',
  'otpHash',
  'recoveryCode',
  'secret',
]);

function sanitizeJson(input: unknown): Prisma.InputJsonValue | undefined {
  if (input === undefined || input === null) return undefined;
  const serialized = JSON.stringify(input, (key, value) => {
    if (REDACTED_KEYS.has(key)) return '[REDACTED]';
    if (typeof value === 'bigint') return value.toString();
    return value;
  });
  return JSON.parse(serialized) as Prisma.InputJsonValue;
}

export async function writeAuditLog(
  input: WriteAuditLogInput,
  tx?: Prisma.TransactionClient,
): Promise<void> {
  const client = tx ?? prisma;
  await client.auditLog.create({
    data: {
      actorUserId: input.actorUserId,
      action: input.action.slice(0, 100),
      entityType: input.entityType.slice(0, 80),
      entityId: input.entityId.slice(0, 120),
      ipAddress: input.ipAddress ? input.ipAddress.slice(0, 64) : null,
      beforeJson: sanitizeJson(input.before),
      afterJson: sanitizeJson(input.after),
    },
  });
}
