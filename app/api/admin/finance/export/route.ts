import { NextRequest, NextResponse } from 'next/server';
import { prisma, assertDatabaseConfigured } from '@/lib/prisma';
import { requireApiSession } from '@/lib/auth';
import { formatWibDateTime, getWibAccountingDateKey } from '@/lib/domain/wib';
import { handleApiError } from '@/lib/api-utils';

function escapeCsvCell(value: string): string {
  // Neutralize CSV formula injection (=, +, -, @)
  const needsPrefix = /^[=+\-@\t\r]/.test(value);
  const safe = needsPrefix ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(req: NextRequest) {
  try {
    const auth = await requireApiSession(req, 'ADMIN');
    if (auth.errorResponse) return auth.errorResponse;
    assertDatabaseConfigured();

    const orders = await prisma.order.findMany({
      where: { status: { not: 'CANCELLED' } },
      orderBy: { createdAt: 'desc' },
      take: 2000,
    });

    const header = [
      'No Pesanan',
      'Tanggal WIB',
      'Hari Pembukuan WIB',
      'Perusahaan',
      'NPWP',
      'Status',
      'Subtotal',
      'DPP',
      'Tarif PPN (%)',
      'PPN',
      'Ongkir',
      'Total Tagihan',
      'Terbayar',
      'NSFP',
    ]
      .map(escapeCsvCell)
      .join(',');

    const lines = orders.map((order) =>
      [
        order.orderNumber,
        formatWibDateTime(order.createdAt),
        getWibAccountingDateKey(order.createdAt),
        order.companyNameSnapshot,
        order.npwpSnapshot ?? '',
        order.status,
        order.subtotal.toString(),
        order.dppAmount.toString(),
        order.taxRateSnapshot.toString(),
        order.taxAmount.toString(),
        order.shippingCost.toString(),
        order.grandTotal.toString(),
        order.totalPaidVerified.toString(),
        order.nsfpNumber ?? '',
      ]
        .map(escapeCsvCell)
        .join(','),
    );

    const csv = [header, ...lines].join('\n');
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="laporan-penjualan-ppn-wib.csv"',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (err) {
    return handleApiError(err, 'admin-finance-export');
  }
}
