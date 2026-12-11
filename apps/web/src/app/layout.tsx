import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rogue Police — Solana Forensic Intelligence",
  description: "Evidence-led Solana token and wallet investigations.",
  applicationName: "Rogue Police",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
