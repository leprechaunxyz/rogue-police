import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export const metadata: Metadata = {
  title: "TokenCasebook — Solana Token & Wallet Intelligence",
  description: "Review Solana tokens and wallet activity using market data, public records and clear explanations of what the information can and cannot show.",
  applicationName: "TokenCasebook",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
