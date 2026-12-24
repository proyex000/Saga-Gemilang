import 'dotenv/config';
import { prisma, assertDatabaseConfigured } from '../lib/prisma';

async function main() {
  if (process.env.NODE_ENV === 'production' || process.env.ALLOW_SAMPLE_SEED !== 'true') {
    console.error(
      'Sample seed DIBLOKIR. Skrip hanya boleh dijalankan saat NODE_ENV !== "production" dan ALLOW_SAMPLE_SEED="true".',
    );
    process.exit(1);
  }

  assertDatabaseConfigured();

  const categories = [
    {
      slug: 'amenities',
      name: 'Amenities',
      description: 'Perlengkapan kamar mandi dan guest amenities untuk hotel, resort, vila, dan fasilitas kesehatan.',
      imageUrl: '/images/category-amenities.jpg',
      sortOrder: 1,
    },
    {
      slug: 'laundry-chemicals',
      name: 'Laundry Chemicals',
      description: 'Bahan kimia pencucian komersial untuk laundry hotel, rumah sakit, dan commercial laundry.',
      imageUrl: '/images/category-laundry.jpg',
      sortOrder: 2,
    },
    {
      slug: 'housekeeping-chemicals',
      name: 'Housekeeping Chemicals',
      description: 'Cairan pembersih, disinfektan, dan sanitasi area publik serta ruang perawatan.',
      imageUrl: '/images/category-housekeeping.jpg',
      sortOrder: 3,
    },
    {
      slug: 'linen-hotel-rumah-sakit',
      name: 'Linen Hotel & Rumah Sakit',
      description: 'Sprei, sarung bantal, duvet cover, handuk, bath mat, dan linen ruang perawatan.',
      imageUrl: '/images/category-linen.jpg',
      sortOrder: 4,
    },
  ];

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      create: { ...cat, isActive: true },
      update: { name: cat.name, description: cat.description, imageUrl: cat.imageUrl, sortOrder: cat.sortOrder },
    });
  }

  console.log('Kategori dasar berhasil disiapkan untuk lingkungan pengembangan.');
}

main()
  .catch((err) => {
    console.error('Gagal menjalankan sample seed:', err instanceof Error ? err.message : 'unknown');
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
