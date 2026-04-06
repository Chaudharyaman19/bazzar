import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/Providers';

export const metadata: Metadata = {
  title: { default: "Bazaar — India's Marketplace", template: "%s | Bazaar" },
  description: "Shop millions of products — Electronics, Fashion, Home & more at the best prices with fast delivery.",
  keywords: ['online shopping', 'india', 'electronics', 'fashion', 'bazaar'],
  themeColor: '#f95013',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
