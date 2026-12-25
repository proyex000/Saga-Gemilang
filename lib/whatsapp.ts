export const WHATSAPP_DIGITS = '628127535396';
export const WHATSAPP_DISPLAY = '+62 812-7535-396';

export function buildWhatsAppUrl(message?: string): string {
  const base = `https://wa.me/${WHATSAPP_DIGITS}`;
  if (!message || message.trim() === '') {
    return base;
  }
  return `${base}?text=${encodeURIComponent(message.trim())}`;
}

export function buildProductWhatsAppUrl(params: {
  name: string;
  priceFormatted: string;
  unit: string;
  slug?: string;
}): string {
  const lines = [
    'Halo Saga Gemilang, saya tertarik dengan produk berikut:',
    `• Produk: ${params.name}`,
    `• Harga katalog: ${params.priceFormatted} / ${params.unit}`,
  ];
  if (params.slug) {
    lines.push(`• Kode tautan: /catalog/${params.slug}`);
  }
  lines.push('Mohon informasi ketersediaan stok dan pemesanannya. Terima kasih.');
  return buildWhatsAppUrl(lines.join('\n'));
}
