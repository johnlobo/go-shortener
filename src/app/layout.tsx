import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Go',
  description: 'Acortador de URLs',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-zinc-50 text-zinc-900 antialiased dark:bg-zinc-950 dark:text-zinc-100">
        {children}
      </body>
    </html>
  );
}
