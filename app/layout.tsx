import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = { title: "Prowider", description: "Lead distribution system" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header>
          <nav>
            <Link href="/">Prowider</Link>
            <Link href="/request-service">Request a service</Link>
            <Link href="/dashboard">Dashboard</Link>
            <Link href="/test-tools">Test tools</Link>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
