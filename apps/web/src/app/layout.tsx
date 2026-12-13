import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RugDossier — Solana Token Intelligence",
  description: "Investigate Solana tokens, trace wallet activity and inspect evidence.",
  applicationName: "RugDossier",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
