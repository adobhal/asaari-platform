import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Asaari',
  description: 'Loan pool securitization and tranching platform',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-bg text-text">{children}</body>
    </html>
  );
}
