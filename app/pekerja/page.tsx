import React from 'react';
import { redirect } from 'next/navigation';
import { getWorkerSession } from '@/lib/auth';
import { isStorageConfigured } from '@/lib/env';
import { prisma } from '@/lib/prisma';
import {
  WorkerDashboardClient,
  type WorkerProductItem,
} from '@/components/worker/worker-dashboard-client';

export const dynamic = 'force-dynamic';

export default async function WorkerDashboardPage() {
  const session = await getWorkerSession();
  if (!session) redirect('/pekerja/login');

  const rows = await prisma.product.findMany({
    where: { deletedAt: null },
    include: {
      category: { select: { slug: true, name: true } },
      images: { orderBy: { sortOrder: 'asc' } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const products: WorkerProductItem[] = rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    categorySlug: row.category.slug,
    categoryName: row.category.name,
    unit: row.unit,
    price: row.price.toString(),
    description: row.description,
    isActive: row.isActive,
    images: row.images.map((img) => ({
      id: img.id,
      url: img.url,
      altText: img.altText,
      sortOrder: img.sortOrder,
    })),
    createdAt: row.createdAt.toISOString(),
  }));

  return (
    <WorkerDashboardClient
      initialProducts={products}
      workerName={session.worker.fullName}
      storageConfigured={isStorageConfigured()}
    />
  );
}
