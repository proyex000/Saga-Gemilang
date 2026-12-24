import React from 'react';
import { CatalogPageContent } from '@/components/storefront/catalog-view';

export const dynamic = 'force-dynamic';

export default async function HospitalSolutionsPage() {
  return CatalogPageContent({
    sector: 'hospital',
    title: 'Solusi Rumah Sakit & Klinik',
    subtitle:
      'Disinfektan, bahan kimia laundry medis, perlengkapan sanitasi, dan linen perawatan dengan dukungan dokumen MSDS/TDS.',
  });
}
