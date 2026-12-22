import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = { title: "Prowider", description: "Lead distribution system" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header>
          <nav className="items-center">
            <Link href="/" className="flex items-center gap-2 text-xl tracking-tight">
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="var(--accent)" strokeWidth="2" aria-hidden="true">
                <path d="M6 14H12M12 14L22 5M12 14H22M12 14L22 23" />
                <g fill="var(--accent)" stroke="none">
                  <circle cx="5" cy="14" r="4" />
                  <circle cx="23" cy="5" r="3" />
                  <circle cx="23" cy="14" r="3" />
                  <circle cx="23" cy="23" r="3" />
                </g>
              </svg>
              <span>Pro<span style={{ color: "var(--accent)" }}>wider</span></span>
            </Link>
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
