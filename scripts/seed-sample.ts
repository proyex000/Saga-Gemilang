import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PRODUCT_CATEGORIES } from '../lib/categories';

if (process.env.NODE_ENV === 'production' || process.env.ALLOW_SAMPLE_SEED !== 'true') {
  console.error(
    'Skrip sampel dinonaktifkan. Hanya jalankan di lingkungan non-produksi dengan ALLOW_SAMPLE_SEED=true.',
  );
  process.exit(1);
}

const prisma = new PrismaClient();

async function main() {
  for (const cat of PRODUCT_CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      create: {
        slug: cat.slug,
        name: cat.name,
        description: cat.description,
        sortOrder: cat.sortOrder,
        isActive: true,
      },
      update: {},
    });
  }

  const catMap = new Map(
    (await prisma.category.findMany()).map((c) => [c.slug, c.id]),
  );

  const samples = [
    {
      slug: 'amenities-dental-kit-standar',
      categorySlug: 'amenities',
      name: 'Dental Kit Standar Hotel (Sampel)',
      unit: 'box isi 100 pcs',
      price: '165000.00',
      description: 'Data sampel pengembangan untuk melihat tampilan katalog.',
    },
    {
      slug: 'laundry-detergent-cair-5l',
      categorySlug: 'laundry-chemicals',
      name: 'Liquid Detergent Laundry 5L (Sampel)',
      unit: 'jerigen 5L',
      price: '145000.00',
      description: 'Data sampel pengembangan untuk melihat tampilan katalog.',
    },
    {
      slug: 'housekeeping-floor-cleaner-5l',
      categorySlug: 'housekeeping-chemicals',
      name: 'Pembersih Lantai Aroma Segar 5L (Sampel)',
      unit: 'jerigen 5L',
      price: '78000.00',
      description: 'Data sampel pengembangan untuk melihat tampilan katalog.',
    },
    {
      slug: 'linen-bath-towel-putih',
      categorySlug: 'linen-hotel-rumah-sakit',
      name: 'Handuk Mandi Putih Hotel (Sampel)',
      unit: 'pcs',
      price: '92000.00',
      description: 'Data sampel pengembangan untuk melihat tampilan katalog.',
    },
  ];

  for (const item of samples) {
    const categoryId = catMap.get(item.categorySlug);
    if (!categoryId) continue;
    await prisma.product.upsert({
      where: { slug: item.slug },
      create: {
        categoryId,
        slug: item.slug,
        name: item.name,
        unit: item.unit,
        price: item.price,
        description: item.description,
        isActive: true,
      },
      update: {},
    });
  }

  console.log('Data sampel katalog non-produksi berhasil ditambahkan.');
}

main()
  .catch((err) => {
    console.error('Gagal menambah sampel:', err instanceof Error ? err.message : 'error');
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
