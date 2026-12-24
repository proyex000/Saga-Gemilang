import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || 'http://localhost:3000';
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/catalog', '/solutions/', '/rfq', '/about', '/contact', '/privacy-policy', '/terms'],
        disallow: ['/staff', '/staff/', '/admin', '/admin/', '/account', '/account/', '/cart', '/checkout', '/api', '/api/', '/onboarding', '/verify-email', '/reset-password'],
      },
    ],
    sitemap: `${baseUrl.replace(/\/$/, '')}/sitemap.xml`,
  };
}
