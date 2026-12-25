import React from 'react';
import { CatalogPageContent } from '@/components/storefront/catalog-view';

export const dynamic = 'force-dynamic';

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; sort?: string; page?: string }>;
}) {
  const params = await searchParams;
  return <CatalogPageContent {...params} />;
}
