import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export const metadata: Metadata = {
  title: "TokenCasebook — Solana Token & Wallet Intelligence",
  description: "Evidence-led Solana token and wallet intelligence, with traceable CoinGecko observations and exportable case reports.",
  applicationName: "TokenCasebook",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
