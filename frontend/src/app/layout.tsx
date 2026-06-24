import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'BOXINOW | Command Center',
  description: 'Smart Food Delivery Box Management Platform - Real-time fleet monitoring and delivery orchestration',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-boxinow-bg text-white`}>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
