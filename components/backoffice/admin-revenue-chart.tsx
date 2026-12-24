'use client';

import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatIDR } from '@/lib/domain/money';

export interface DailySalesPoint {
  dateKey: string;
  sales: number;
  collected: number;
}

export function AdminRevenueChart({ data }: { data: DailySalesPoint[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-[#666670]">
        Belum ada data penjualan pada rentang waktu ini.
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E6E6EB" vertical={false} />
          <XAxis dataKey="dateKey" tick={{ fontSize: 11, fill: '#666670' }} />
          <YAxis
            tick={{ fontSize: 11, fill: '#666670' }}
            tickFormatter={(v: number) => (v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}jt` : `${Math.round(v / 1000)}rb`)}
          />
          <Tooltip
            formatter={(value) => formatIDR(Number(Array.isArray(value) ? value[0] : (value ?? 0)))}
            contentStyle={{
              backgroundColor: '#FFFFFF',
              borderColor: '#E6E6EB',
              borderRadius: '8px',
              fontSize: '12px',
            }}
          />
          <Bar dataKey="sales" name="Penjualan Kotor" fill="#1A1A1A" radius={[4, 4, 0, 0]} />
          <Bar dataKey="collected" name="Kas Diterima" fill="#B82026" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
