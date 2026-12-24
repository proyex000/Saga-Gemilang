import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, assertDatabaseConfigured } from '@/lib/prisma';
import { requireApiSession } from '@/lib/auth';
import { writeAuditLog } from '@/lib/audit';
import { handleApiError } from '@/lib/api-utils';

const schema = z.object({
  decision: z.enum(['APPROVE', 'REJECT']),
  reviewNote: z.string().max(255).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireApiSession(req, 'ADMIN');
    if (auth.errorResponse || !auth.session) return auth.errorResponse!;
    assertDatabaseConfigured();

    const { id } = await context.params;
    const body: unknown = await req.json();
    const parsed = schema.parse(body);

    const reqRow = await prisma.priceChangeRequest.findUnique({ where: { id } });
    if (!reqRow || reqRow.status !== 'PENDING') {
      return NextResponse.json({ error: 'Pengajuan perubahan harga tidak ditemukan.' }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.priceChangeRequest.update({
        where: { id: reqRow.id },
        data: {
          status: parsed.decision === 'APPROVE' ? 'APPROVED' : 'REJECTED',
          reviewNote: parsed.reviewNote?.trim() || null,
          reviewedById: auth.session!.user.id,
          reviewedAt: new Date(),
        },
      });

      await tx.product.update({
        where: { id: reqRow.productId },
        data: {
          ...(parsed.decision === 'APPROVE' ? { basePrice: reqRow.newBasePrice } : {}),
          priceApprovalStatus: parsed.decision === 'APPROVE' ? 'APPROVED' : 'REJECTED',
        },
      });

      await writeAuditLog(
        {
          actorUserId: auth.session!.user.id,
          action: parsed.decision === 'APPROVE' ? 'PRICE_CHANGE_APPROVED' : 'PRICE_CHANGE_REJECTED',
          entityType: 'PriceChangeRequest',
          entityId: reqRow.id,
          after: { newBasePrice: reqRow.newBasePrice.toString(), decision: parsed.decision },
        },
        tx,
      );
    });

    return NextResponse.json({
      message:
        parsed.decision === 'APPROVE'
          ? 'Perubahan harga disetujui dan langsung berlaku.'
          : 'Pengajuan perubahan harga ditolak.',
    });
  } catch (err) {
    return handleApiError(err, 'admin-price-request');
  }
}
