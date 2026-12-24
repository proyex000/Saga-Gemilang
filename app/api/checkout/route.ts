import { NextRequest, NextResponse } from 'next/server';
import { prisma, assertDatabaseConfigured, withDeadlockRetry } from '@/lib/prisma';
import { requireApiSession } from '@/lib/auth';
import { checkoutInputSchema } from '@/lib/domain/validation';
import {
  computeOrderTotals,
  resolveUnitPriceTier,
  senToDecimalString,
  toSen,
} from '@/lib/domain/money';
import { computeDueDateWib } from '@/lib/domain/wib';
import { getStoreSettings } from '@/lib/settings';
import { writeAuditLog } from '@/lib/audit';
import { generateBusinessNumber, handleApiError } from '@/lib/api-utils';

/**
 * Zero-trust atomic checkout inside MySQL InnoDB transaction with P2034 deadlock retry.
 * Client sends ONLY { addressId, customerPoNumber, requestTaxInvoice, paymentOption, notes, idempotencyKey }.
 * All prices, tier discounts, PPN, shipping, credit limit, and stock are strictly recomputed from DB.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireApiSession(req, 'BUYER');
    if (auth.errorResponse || !auth.session) return auth.errorResponse!;

    assertDatabaseConfigured();
    const userId = auth.session.user.id;
    const companyId = auth.session.user.companyId;
    if (!companyId) {
      return NextResponse.json(
        { error: 'Lengkapi profil perusahaan Anda terlebih dahulu sebelum checkout.' },
        { status: 400 },
      );
    }

    const body: unknown = await req.json();
    const parsed = checkoutInputSchema.parse(body);
    const settings = await getStoreSettings();

    // Idempotency replay check before starting a heavy transaction
    const existingOrder = await prisma.order.findUnique({
      where: { idempotencyKey: parsed.idempotencyKey },
      select: { orderNumber: true, companyId: true, status: true },
    });
    if (existingOrder) {
      if (existingOrder.companyId !== companyId) {
        return NextResponse.json({ error: 'Kunci transaksi tidak valid.' }, { status: 409 });
      }
      return NextResponse.json({
        orderNumber: existingOrder.orderNumber,
        status: existingOrder.status,
        replayed: true,
      });
    }

    const createdOrder = await withDeadlockRetry(async () => {
      return prisma.$transaction(async (tx) => {
        const company = await tx.companyProfile.findUnique({
          where: { id: companyId },
        });
        if (!company || !company.onboardingDone) {
          throw new Error('Profil perusahaan wajib dilengkapi sebelum membuat pesanan.');
        }

        const shippingAddress = await tx.address.findFirst({
          where: { id: parsed.addressId, companyId },
        });
        if (!shippingAddress) {
          throw new Error('Alamat pengiriman tidak ditemukan.');
        }
        const billingAddress =
          (await tx.address.findFirst({ where: { companyId, isBilling: true } })) ??
          shippingAddress;

        const cart = await tx.cart.findUnique({
          where: { userId },
          include: {
            items: {
              include: {
                product: {
                  include: { priceTiers: true },
                },
              },
            },
          },
        });
        if (!cart || cart.items.length === 0) {
          throw new Error('Keranjang belanja Anda masih kosong.');
        }

        // Sort productId ascending strictly before acquiring row locks to prevent MySQL deadlocks
        const sortedItems = [...cart.items].sort((a, b) =>
          a.productId.localeCompare(b.productId),
        );

        const lineResults = [];
        const orderItemData = [];

        for (const item of sortedItems) {
          // Atomic conditional decrement in InnoDB: fails if stockQty < qty
          const decremented = await tx.product.updateMany({
            where: {
              id: item.productId,
              isActive: true,
              deletedAt: null,
              stockQty: { gte: item.quantity },
            },
            data: {
              stockQty: { decrement: item.quantity },
            },
          });
          if (decremented.count !== 1) {
            throw new Error(`Stok tidak cukup untuk produk ${item.product.name}.`);
          }

          const freshProduct = await tx.product.findUnique({
            where: { id: item.productId },
            include: { priceTiers: true },
          });
          if (!freshProduct) {
            throw new Error('Produk tidak ditemukan.');
          }

          if (item.quantity < freshProduct.moq) {
            throw new Error(
              `Jumlah minimal untuk ${freshProduct.name} adalah ${freshProduct.moq} ${freshProduct.unit}.`,
            );
          }
          if (
            freshProduct.orderMultiple > 1 &&
            item.quantity % freshProduct.orderMultiple !== 0
          ) {
            throw new Error(
              `Jumlah pesanan ${freshProduct.name} harus kelipatan ${freshProduct.orderMultiple}.`,
            );
          }

          const calc = resolveUnitPriceTier({
            quantity: item.quantity,
            basePrice: freshProduct.basePrice.toString(),
            tiers: freshProduct.priceTiers.map((t) => ({
              minQty: t.minQty,
              unitPrice: t.unitPrice.toString(),
            })),
          });
          lineResults.push(calc);
          orderItemData.push({
            productId: freshProduct.id,
            skuSnapshot: freshProduct.sku,
            nameSnapshot: freshProduct.name,
            unitSnapshot: freshProduct.unit,
            quantity: item.quantity,
            basePriceSnapshot: senToDecimalString(calc.baseUnitPriceSen),
            unitPriceSnapshot: senToDecimalString(calc.appliedUnitPriceSen),
            costPriceSnapshot: freshProduct.costPrice.toString(),
            lineTotal: senToDecimalString(calc.lineTotalSen),
            stockAfter: freshProduct.stockQty,
          });
        }

        const freeShippingMinSen = settings.freeShippingMinSubtotal
          ? toSen(settings.freeShippingMinSubtotal)
          : null;
        const defaultShippingSen = settings.defaultShippingCost
          ? toSen(settings.defaultShippingCost)
          : null;

        const totals = computeOrderTotals(lineResults, {
          scheme: settings.taxScheme,
          freeShippingMinSubtotalSen: freeShippingMinSen,
          defaultShippingCostSen: defaultShippingSen,
        });

        let paymentTermDays = 0;
        if (parsed.paymentOption === 'TEMPO') {
          if (!company.isVerified || company.paymentTermDays <= 0) {
            throw new Error('Akun perusahaan Anda belum memenuhi syarat pembayaran Tempo.');
          }
          const outstandingAgg = await tx.order.aggregate({
            where: {
              companyId,
              paymentMethod: 'TEMPO',
              status: {
                in: [
                  'PENDING_CONFIRMATION',
                  'AWAITING_PAYMENT',
                  'PAYMENT_REVIEW',
                  'PARTIALLY_PAID',
                  'PROCESSING',
                  'SHIPPED',
                ],
              },
            },
            _sum: { grandTotal: true, totalPaidVerified: true },
          });
          const owedTotal = toSen(outstandingAgg._sum.grandTotal?.toString() ?? '0');
          const paidTotal = toSen(outstandingAgg._sum.totalPaidVerified?.toString() ?? '0');
          const currentExposure = owedTotal > paidTotal ? owedTotal - paidTotal : BigInt(0);
          const limitSen = toSen(company.creditLimit.toString());

          if (currentExposure + totals.grandTotalSen > limitSen) {
            throw new Error('Limit kredit Tempo perusahaan Anda tidak mencukupi untuk pesanan ini.');
          }
          paymentTermDays = company.paymentTermDays;
        }

        const orderNumber = generateBusinessNumber('SG-ORD');
        const now = new Date();
        const dueDate = paymentTermDays > 0 ? computeDueDateWib(now, paymentTermDays) : null;

        const order = await tx.order.create({
          data: {
            orderNumber,
            idempotencyKey: parsed.idempotencyKey,
            version: 1,
            companyId,
            buyerUserId: userId,
            status: 'PENDING_CONFIRMATION',
            paymentMethod: parsed.paymentOption,
            paymentTermDays,
            dueDate,
            customerPoNumber: parsed.customerPoNumber?.trim() || null,
            requestTaxInvoice: parsed.requestTaxInvoice,
            subtotal: senToDecimalString(totals.subtotalSen),
            tierDiscountTotal: senToDecimalString(totals.tierDiscountTotalSen),
            taxSchemeSnapshot: settings.taxScheme,
            taxRateSnapshot: totals.taxRatePercent,
            dppAmount: senToDecimalString(totals.dppAmountSen),
            taxAmount: senToDecimalString(totals.taxAmountSen),
            shippingCost: senToDecimalString(totals.shippingCostSen),
            shippingConfirmed: totals.isFreeShipping,
            grandTotal: senToDecimalString(totals.grandTotalSen),
            companyNameSnapshot: company.companyName,
            npwpSnapshot: company.npwpNumber,
            shippingAddressJson: {
              label: shippingAddress.label,
              recipientName: shippingAddress.recipientName,
              phone: shippingAddress.phone,
              streetAddress: shippingAddress.streetAddress,
              city: shippingAddress.city,
              province: shippingAddress.province,
              postalCode: shippingAddress.postalCode,
            },
            billingAddressJson: {
              label: billingAddress.label,
              recipientName: billingAddress.recipientName,
              phone: billingAddress.phone,
              streetAddress: billingAddress.streetAddress,
              city: billingAddress.city,
              province: billingAddress.province,
              postalCode: billingAddress.postalCode,
            },
            notes: parsed.notes?.trim() || null,
            items: {
              create: orderItemData.map((row) => ({
                productId: row.productId,
                skuSnapshot: row.skuSnapshot,
                nameSnapshot: row.nameSnapshot,
                unitSnapshot: row.unitSnapshot,
                quantity: row.quantity,
                basePriceSnapshot: row.basePriceSnapshot,
                unitPriceSnapshot: row.unitPriceSnapshot,
                costPriceSnapshot: row.costPriceSnapshot,
                lineTotal: row.lineTotal,
              })),
            },
            statusHistory: {
              create: {
                fromStatus: null,
                toStatus: 'PENDING_CONFIRMATION',
                note: 'Pesanan berhasil dibuat oleh pembeli.',
                actorUserId: userId,
              },
            },
          },
        });

        for (const row of orderItemData) {
          await tx.stockMovement.create({
            data: {
              productId: row.productId,
              type: 'ORDER_DEDUCT',
              deltaQty: -row.quantity,
              balanceAfter: row.stockAfter,
              referenceId: order.orderNumber,
              reason: `Pengurangan stok pesanan ${order.orderNumber}`,
              actorUserId: userId,
            },
          });
        }

        await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

        await writeAuditLog(
          {
            actorUserId: userId,
            action: 'ORDER_CREATED',
            entityType: 'Order',
            entityId: order.id,
            after: {
              orderNumber: order.orderNumber,
              grandTotal: order.grandTotal.toString(),
              paymentMethod: order.paymentMethod,
            },
          },
          tx,
        );

        return order;
      });
    });

    return NextResponse.json(
      {
        orderNumber: createdOrder.orderNumber,
        status: createdOrder.status,
        grandTotal: createdOrder.grandTotal.toString(),
        message: 'Pesanan berhasil dibuat dan menunggu konfirmasi ongkos kirim oleh tim kami.',
      },
      { status: 201 },
    );
  } catch (err) {
    return handleApiError(err, 'checkout');
  }
}
