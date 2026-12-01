// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Apex Journal — Trading Analytics',
  description: 'Professional trading journal and analytics platform for forex and crypto traders using ICT/Smart Money Concepts.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-full bg-background text-foreground">{children}</body>
    </html>
  );
}
