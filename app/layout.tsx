import type { Metadata } from 'next';
import './globals.css';

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Saga Gemilang — Hospitality Supplier',
    template: '%s | Saga Gemilang',
  },
  description:
    'Pemasok B2B amenities, laundry chemicals, housekeeping chemicals, dan linen untuk hotel, resort, vila, rumah sakit, klinik, dan commercial laundry di Indonesia.',
  openGraph: {
    title: 'Saga Gemilang — Hospitality Supplier',
    description:
      'Pemasok B2B amenities, laundry chemicals, housekeeping chemicals, dan linen untuk hotel, resort, vila, rumah sakit, klinik, dan commercial laundry di Indonesia.',
    type: 'website',
    locale: 'id_ID',
    siteName: 'Saga Gemilang',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Saga Gemilang — Hospitality Supplier',
    description:
      'Pemasok B2B amenities, laundry chemicals, housekeeping chemicals, dan linen untuk hotel, rumah sakit, dan commercial laundry.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-white text-[#2E2E32] antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
