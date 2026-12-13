import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RugScope — Solana Token Intelligence",
  description: "Investigate Solana tokens, trace wallet activity and inspect evidence.",
  applicationName: "RugScope",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
