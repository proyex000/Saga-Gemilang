import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Saga Gemilang | Hospitality Supplier', template: '%s | Saga Gemilang' },
  description: 'Pemasok amenities, laundry chemicals, housekeeping chemicals, dan linen untuk hotel dan rumah sakit.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
