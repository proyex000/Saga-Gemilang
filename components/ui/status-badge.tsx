import React from 'react';
import { ORDER_STATUS_LABELS, ORDER_STATUS_TONES, type OrderStatusCode } from '@/lib/domain/order-state';

type Tone = 'success' | 'info' | 'warning' | 'danger' | 'neutral';

const TONE_CLASSES: Record<Tone, string> = {
  success: 'bg-[#EBF7F1] text-[#157347] border-[#CCEBD9]',
  info: 'bg-[#EEF4FF] text-[#1D4ED8] border-[#CFE0FF]',
  warning: 'bg-[#FEF6E7] text-[#B45309] border-[#F8DFB0]',
  danger: 'bg-[#FEECEC] text-[#991B1B] border-[#F8CCCC]',
  neutral: 'bg-[#F8F8FA] text-[#666670] border-[#E6E6EB]',
};

export function SemanticStatusBadge({ label, tone }: { label: string; tone: Tone }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded border px-2 py-0.5 text-xs font-medium ${TONE_CLASSES[tone]}`}
    >
      {label}
    </span>
  );
}

export function OrderStatusBadge({ status }: { status: OrderStatusCode }) {
  return (
    <SemanticStatusBadge
      label={ORDER_STATUS_LABELS[status]}
      tone={ORDER_STATUS_TONES[status]}
    />
  );
}
