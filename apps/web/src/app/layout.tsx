import type { Metadata } from 'next';
import { Outfit, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  variable: '--font-outfit',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '700', '800'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'AI Wrapped 2026 · Tu año con la IA',
  description:
    'Analiza tus historiales locales con MCP, descarga tus tarjetas 9:16 y compara tu año en Modo Pro y Modo Caos.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${outfit.variable} ${jetbrainsMono.variable} dark`}>
      <body className="min-h-screen bg-[#0a0a0e] font-sans text-[#f4f4f8] antialiased">
        {children}
      </body>
    </html>
  );
}
