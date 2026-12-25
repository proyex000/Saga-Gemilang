export interface CategoryMeta {
  slug: string;
  name: string;
  description: string;
  image: string;
  alt: string;
  sortOrder: number;
}

export const PRODUCT_CATEGORIES: CategoryMeta[] = [
  {
    slug: 'amenities',
    name: 'Amenities',
    description: 'Sabun, sampo, dental kit, shower cap, slipper, comb, dan vanity kit kamar.',
    image: '/images/category-amenities.jpg',
    alt: 'Koleksi produk amenities kamar hotel',
    sortOrder: 1,
  },
  {
    slug: 'laundry-chemicals',
    name: 'Laundry Chemicals',
    description: 'Detergent, alkali, emulsifier, bleach, softener, neutralizer, dan spotting agent.',
    image: '/images/category-laundry.jpg',
    alt: 'Jerigen laundry chemicals komersial',
    sortOrder: 2,
  },
  {
    slug: 'housekeeping-chemicals',
    name: 'Housekeeping Chemicals',
    description: 'Pembersih lantai, kaca, toilet, disinfektan, scale remover, dan sanitizer.',
    image: '/images/category-housekeeping.jpg',
    alt: 'Botol pembersih dan disinfektan housekeeping',
    sortOrder: 3,
  },
  {
    slug: 'linen-hotel-rumah-sakit',
    name: 'Linen Hotel & Rumah Sakit',
    description: 'Bed sheet, sarung bantal, duvet cover, handuk, bathrobe, dan linen perawatan.',
    image: '/images/category-linen.jpg',
    alt: 'Tumpukan linen putih hotel dan rumah sakit',
    sortOrder: 4,
  },
];

export function findCategoryMeta(slug: string): CategoryMeta | undefined {
  return PRODUCT_CATEGORIES.find((cat) => cat.slug === slug);
}
