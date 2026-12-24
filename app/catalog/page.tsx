import React from 'react';
import { CatalogPageContent } from '@/components/storefront/catalog-view';

export const dynamic = 'force-dynamic';

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const pick = (k: string) => (typeof sp[k] === 'string' ? sp[k] : undefined);
  const sectorRaw = pick('sector');
  const sector = sectorRaw === 'hotel' || sectorRaw === 'hospital' ? sectorRaw : undefined;

  return CatalogPageContent({
    q: pick('q'),
    category: pick('category'),
    sector,
    msds: pick('msds'),
    available: pick('available'),
    sort: pick('sort'),
    page: pick('page'),
  });
}
