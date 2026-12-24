import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { computeGrossMarginPercent, formatIDR, toSen } from '@/lib/domain/money';
import { getWibAccountingDateKey } from '@/lib/domain/wib';
import { BackofficeShell } from '@/components/backoffice/portal-shell';
import { ADMIN_NAV_ITEMS } from '@/lib/portal-nav';
import { AdminRevenueChart, type DailySalesPoint } from '@/components/backoffice/admin-revenue-chart';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const session = await getSession('ADMIN');
  if (!session) redirect('/admin/login');

  let grossSalesSen = BigInt(0);
  let netRevenueSen = BigInt(0);
  let cashCollectedSen = BigInt(0);
  let receivablesSen = BigInt(0);
  let totalCostSen = BigInt(0);
  let orderCount = 0;
  let chartData: DailySalesPoint[] = [];

  if (isDatabaseConfigured()) {
    const orders = await prisma.order.findMany({
      where: { status: { not: 'CANCELLED' } },
      include: { items: true },
      orderBy: { createdAt: 'desc' },
      take: 500,
    });

    orderCount = orders.length;
    const dayMap = new Map<string, { sales: number; collected: number }>();

    for (const o of orders) {
      const grandSen = toSen(o.grandTotal.toString());
      const subSen = toSen(o.subtotal.toString());
      const paidSen = toSen(o.totalPaidVerified.toString());
      grossSalesSen += grandSen;
      netRevenueSen += subSen;
      cashCollectedSen += paidSen;
      if (grandSen > paidSen) receivablesSen += grandSen - paidSen;

      for (const item of o.items) {
        totalCostSen += toSen(item.costPriceSnapshot.toString()) * BigInt(item.quantity);
      }

      const key = getWibAccountingDateKey(o.createdAt);
      const prev = dayMap.get(key) ?? { sales: 0, collected: 0 };
      prev.sales += Number(grandSen / BigInt(100));
      prev.collected += Number(paidSen / BigInt(100));
      dayMap.set(key, prev);
    }

    chartData = [...dayMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([dateKey, vals]) => ({ dateKey, sales: vals.sales, collected: vals.collected }));
  }

  const grossProfitSen = netRevenueSen - totalCostSen;
  const marginPct = computeGrossMarginPercent(netRevenueSen, totalCostSen);
  const aovSen = orderCount > 0 ? grossSalesSen / BigInt(orderCount) : BigInt(0);

  const kpis = [
    { label: 'Penjualan Kotor', value: formatIDR(grossSalesSen, true) },
    { label: 'Pendapatan Bersih', value: formatIDR(netRevenueSen, true) },
    { label: 'Kas Terverifikasi', value: formatIDR(cashCollectedSen, true) },
    { label: 'Piutang / Tempo', value: formatIDR(receivablesSen, true) },
    { label: 'Laba Kotor (Est.)', value: formatIDR(grossProfitSen, true) },
    { label: 'Margin Kotor', value: `${marginPct.toFixed(1)}%` },
    { label: 'Jumlah Pesanan', value: String(orderCount) },
    { label: 'Rata-rata Order (AOV)', value: formatIDR(aovSen, true) },
  ];

  return (
    <BackofficeShell
      portalLabel="Portal Administrator"
      portalScope="ADMIN"
      userName={session.user.fullName}
      navItems={ADMIN_NAV_ITEMS}
    >
      <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">Dashboard Eksekutif</h1>
      <p className="mt-1 text-sm text-[#666670]">
        Seluruh laporan tanggal dan pembukuan dihitung menggunakan zona waktu Asia/Jakarta (WIB).
      </p>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-[#E6E6EB] bg-white p-5">
            <p className="text-xs font-medium text-[#666670]">{kpi.label}</p>
            <p className="mt-2 tabular-nums whitespace-nowrap text-xl font-bold text-[#1A1A1A]">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-xl border border-[#E6E6EB] bg-white p-6">
        <h2 className="mb-4 text-base font-semibold text-[#1A1A1A]">
          Tren Penjualan &amp; Kas Diterima (WIB)
        </h2>
        <AdminRevenueChart data={chartData} />
      </div>
    </BackofficeShell>
  );
}
