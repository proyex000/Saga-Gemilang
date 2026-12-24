export type OrderStatusCode =
  | 'PENDING_CONFIRMATION'
  | 'AWAITING_PAYMENT'
  | 'PAYMENT_REVIEW'
  | 'PARTIALLY_PAID'
  | 'PAID'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'COMPLETED'
  | 'CANCELLED';

export type UserRoleCode = 'CUSTOMER' | 'STAFF' | 'ADMIN' | 'SUPER_ADMIN';
export type PortalScopeCode = 'BUYER' | 'STAFF' | 'ADMIN';

const ALLOWED_TRANSITIONS: Record<OrderStatusCode, readonly OrderStatusCode[]> = {
  PENDING_CONFIRMATION: ['AWAITING_PAYMENT', 'PROCESSING', 'CANCELLED'],
  AWAITING_PAYMENT: ['PAYMENT_REVIEW', 'CANCELLED'],
  PAYMENT_REVIEW: ['PARTIALLY_PAID', 'PAID', 'AWAITING_PAYMENT'],
  PARTIALLY_PAID: ['PAYMENT_REVIEW', 'PAID', 'CANCELLED'],
  PAID: ['PROCESSING'],
  PROCESSING: ['SHIPPED'],
  SHIPPED: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
};

export interface TransitionContext {
  from: OrderStatusCode;
  to: OrderStatusCode;
  isApprovedTempo?: boolean;
  hasCourierAndTracking?: boolean;
  reason?: string;
}

export function canTransitionOrderStatus(ctx: TransitionContext): {
  allowed: boolean;
  error?: string;
} {
  const allowedTargets = ALLOWED_TRANSITIONS[ctx.from] ?? [];
  if (!allowedTargets.includes(ctx.to)) {
    return {
      allowed: false,
      error: `Perubahan status dari ${ORDER_STATUS_LABELS[ctx.from]} ke ${ORDER_STATUS_LABELS[ctx.to]} tidak diizinkan.`,
    };
  }

  if (ctx.from === 'PENDING_CONFIRMATION' && ctx.to === 'PROCESSING' && !ctx.isApprovedTempo) {
    return {
      allowed: false,
      error: 'Pesanan hanya dapat langsung diproses untuk akun Tempo yang telah disetujui.',
    };
  }

  if (ctx.to === 'SHIPPED' && !ctx.hasCourierAndTracking) {
    return {
      allowed: false,
      error: 'Nama kurir/armada dan nomor resi atau surat jalan wajib diisi sebelum mengirim.',
    };
  }

  if (ctx.to === 'CANCELLED' && (!ctx.reason || ctx.reason.trim().length < 5)) {
    return {
      allowed: false,
      error: 'Alasan pembatalan wajib diisi minimal 5 karakter.',
    };
  }

  if (ctx.from === 'PAYMENT_REVIEW' && ctx.to === 'AWAITING_PAYMENT' && (!ctx.reason || ctx.reason.trim().length < 5)) {
    return {
      allowed: false,
      error: 'Alasan penolakan bukti transfer wajib diisi minimal 5 karakter.',
    };
  }

  return { allowed: true };
}

export const ORDER_STATUS_LABELS: Record<OrderStatusCode, string> = {
  PENDING_CONFIRMATION: 'Menunggu Konfirmasi Ongkir',
  AWAITING_PAYMENT: 'Menunggu Pembayaran',
  PAYMENT_REVIEW: 'Menunggu Verifikasi',
  PARTIALLY_PAID: 'Dibayar Sebagian (DP)',
  PAID: 'Lunas',
  PROCESSING: 'Sedang Diproses',
  SHIPPED: 'Dalam Pengiriman',
  COMPLETED: 'Selesai',
  CANCELLED: 'Dibatalkan',
};

export const ORDER_STATUS_TONES: Record<
  OrderStatusCode,
  'success' | 'info' | 'warning' | 'danger' | 'neutral'
> = {
  PENDING_CONFIRMATION: 'warning',
  AWAITING_PAYMENT: 'warning',
  PAYMENT_REVIEW: 'info',
  PARTIALLY_PAID: 'info',
  PAID: 'success',
  PROCESSING: 'info',
  SHIPPED: 'info',
  COMPLETED: 'success',
  CANCELLED: 'danger',
};

export function checkPortalScopeAccess(role: UserRoleCode, scope: PortalScopeCode): boolean {
  if (scope === 'BUYER') return role === 'CUSTOMER';
  if (scope === 'STAFF') return role === 'STAFF' || role === 'ADMIN' || role === 'SUPER_ADMIN';
  if (scope === 'ADMIN') return role === 'ADMIN' || role === 'SUPER_ADMIN';
  return false;
}

export function canAccessOrderByCompany(params: {
  role: UserRoleCode;
  userCompanyId: string | null;
  orderCompanyId: string;
}): boolean {
  if (params.role === 'ADMIN' || params.role === 'SUPER_ADMIN' || params.role === 'STAFF') {
    return true;
  }
  return Boolean(params.userCompanyId && params.userCompanyId === params.orderCompanyId);
}

export function hasPermission(
  role: UserRoleCode,
  permissions: Record<string, boolean> | null | undefined,
  permissionKey: string,
): boolean {
  if (role === 'ADMIN' || role === 'SUPER_ADMIN') return true;
  if (role !== 'STAFF') return false;
  return Boolean(permissions && permissions[permissionKey] === true);
}

export function canStaffViewFinancials(role: UserRoleCode): boolean {
  return role === 'ADMIN' || role === 'SUPER_ADMIN';
}

export function canVerifyPayment(
  role: UserRoleCode,
  permissions: Record<string, boolean> | null | undefined,
): boolean {
  if (role === 'ADMIN' || role === 'SUPER_ADMIN') return true;
  return hasPermission(role, permissions, 'payment.verify');
}

export function stripFinancialFieldsForStaff<T extends Record<string, unknown>>(
  record: T,
  role: UserRoleCode,
): Partial<T> {
  if (role === 'ADMIN' || role === 'SUPER_ADMIN') {
    return record;
  }
  const forbiddenKeys = new Set([
    'costPrice',
    'costPriceSnapshot',
    'grossProfit',
    'grossMargin',
    'revenue',
    'cashCollected',
    'marginPercent',
  ]);
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(record)) {
    if (!forbiddenKeys.has(key)) {
      cleaned[key] = value;
    }
  }
  return cleaned as Partial<T>;
}

/**
 * Check whether a payment proof hash or bank reference duplicates an existing payment record.
 */
export function detectDuplicatePayment(params: {
  proofSha256Hash: string;
  bankReferenceNumber?: string | null;
  existingRecords: Array<{
    id: string;
    orderId: string;
    proofSha256Hash: string;
    bankReferenceNumber: string | null;
  }>;
}): { isDuplicate: boolean; reasons: string[] } {
  const reasons: string[] = [];
  const normalizedRef = params.bankReferenceNumber?.trim().toLowerCase() ?? '';

  for (const row of params.existingRecords) {
    if (row.proofSha256Hash === params.proofSha256Hash) {
      reasons.push('Berkas bukti transfer yang identik sudah pernah diunggah sebelumnya.');
      break;
    }
  }

  if (normalizedRef.length > 0) {
    for (const row of params.existingRecords) {
      if (row.bankReferenceNumber && row.bankReferenceNumber.trim().toLowerCase() === normalizedRef) {
        reasons.push('Nomor referensi bank sudah terdaftar pada pembayaran lain.');
        break;
      }
    }
  }

  return {
    isDuplicate: reasons.length > 0,
    reasons,
  };
}
