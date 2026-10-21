import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { Navbar } from '@/components/navbar';
import { Sidebar } from '@/components/sidebar';
import { MobileNav } from '@/components/mobile-nav';
import { Toaster } from '@/components/ui/sonner';
import { getSession } from '@/lib/auth';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'QC Inspection System | Narmada Water Resources, Jamnagar',
  description: 'Civil Engineering Quality Control Site Inspection & Monitoring System - Quality Control Sub-Division, Jamnagar, Gujarat',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSession();

  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-screen flex flex-col overflow-x-hidden bg-slate-100 text-slate-900">
        <Navbar user={user} />
        <div className="flex-1 flex min-h-0 w-full items-start">
          <Sidebar user={user} />
          <main className="min-w-0 flex-1 w-full max-w-7xl mx-auto p-3 sm:p-4 md:p-6 lg:p-8 pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-8">
            {children}
          </main>
        </div>
        <MobileNav />
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}
