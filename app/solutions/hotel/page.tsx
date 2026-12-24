import React from 'react';
import { CatalogPageContent } from '@/components/storefront/catalog-view';

export const dynamic = 'force-dynamic';

export default async function HotelSolutionsPage() {
  return CatalogPageContent({
    sector: 'hotel',
    title: 'Solusi Hotel, Resort & Vila',
    subtitle:
      'Lini amenities kamar tamu, bahan kimia laundry & housekeeping, serta linen kualitas hotel untuk mendukung standar kenyamanan tamu.',
  });
}
