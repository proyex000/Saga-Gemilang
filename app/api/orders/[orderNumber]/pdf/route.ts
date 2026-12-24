import { NextRequest, NextResponse } from 'next/server';
import { prisma, assertDatabaseConfigured } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { canAccessOrderByCompany, ORDER_STATUS_LABELS } from '@/lib/domain/order-state';
import { renderOrderPdfBuffer } from '@/lib/pdf';
import { getStoreSettings } from '@/lib/settings';
import { handleApiError } from '@/lib/api-utils';

function formatAddrJson(raw: unknown): string {
  if (!raw || typeof raw !== 'object') return '-';
  const a = raw as Record<string, unknown>;
  return [
    a.recipientName,
    a.streetAddress,
    [a.city, a.province, a.postalCode].filter(Boolean).join(', '),
    a.phone,
  ]
    .filter((v) => typeof v === 'string' && v.trim())
    .join('\n');
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ orderNumber: string }> },
) {
  try {
    assertDatabaseConfigured();
    const { orderNumber } = await context.params;
    const rawKind = (req.nextUrl.searchParams.get('kind') ?? 'INVOICE').toUpperCase();
    const kind: 'PO' | 'INVOICE' | 'SURAT_JALAN' =
      rawKind === 'PO' || rawKind === 'SURAT_JALAN' ? rawKind : 'INVOICE';

    // Check any authenticated portal session strictly
    const adminSession = await getSession('ADMIN');
    const staffSession = adminSession ?? (await getSession('STAFF'));
    const activeSession = staffSession ?? (await getSession('BUYER'));

    if (!activeSession) {
      return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 });
    }

    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: { items: true },
    });
    if (!order) {
      return NextResponse.json({ error: 'Dokumen tidak ditemukan.' }, { status: 404 });
    }

    if (
      !canAccessOrderByCompany({
        role: activeSession.user.role,
        userCompanyId: activeSession.user.companyId,
        orderCompanyId: order.companyId,
      })
    ) {
      return NextResponse.json({ error: 'Dokumen tidak ditemukan.' }, { status: 404 });
    }

    const settings = await getStoreSettings();
    const pdfBuffer = await renderOrderPdfBuffer({
      kind,
      orderNumber: order.orderNumber,
      createdAt: order.createdAt,
      dueDate: order.dueDate,
      statusLabel: ORDER_STATUS_LABELS[order.status],
      customerPoNumber: order.customerPoNumber,
      companyName: order.companyNameSnapshot,
      npwp: order.npwpSnapshot,
      shippingAddressText: formatAddrJson(order.shippingAddressJson),
      billingAddressText: formatAddrJson(order.billingAddressJson),
      courierName: order.courierName,
      trackingNumber: order.trackingNumber,
      items: order.items.map((item) => ({
        sku: item.skuSnapshot,
        name: item.nameSnapshot,
        unit: item.unitSnapshot,
        quantity: item.quantity,
        unitPrice: item.unitPriceSnapshot.toString(),
        lineTotal: item.lineTotal.toString(),
      })),
      subtotal: order.subtotal.toString(),
      dppAmount: order.dppAmount.toString(),
      taxRatePercent: order.taxRateSnapshot.toString(),
      taxAmount: order.taxAmount.toString(),
      shippingCost: order.shippingCost.toString(),
      shippingConfirmed: order.shippingConfirmed,
      grandTotal: order.grandTotal.toString(),
      sellerName: settings.companyName,
      sellerAddress: settings.companyAddress,
      sellerNpwp: settings.companyNpwp,
      sellerWhatsapp: settings.whatsappNumber,
      bankAccounts: settings.bankAccounts,
      notes: order.notes,
    });

    const safeFileName = `${kind}-${order.orderNumber}.pdf`.replace(/[^a-zA-Z0-9._\-]/g, '_');
    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${safeFileName}"`,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (err) {
    return handleApiError(err, 'order-pdf');
  }
}
