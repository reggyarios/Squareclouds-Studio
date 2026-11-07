import type { Metadata } from "next";
import { Inter, Montserrat } from "next/font/google";
import "../globals.css";
import { CustomScrollbar } from "@/components/CustomScrollbar";

// Font sama dengan landing (variabel CSS yang sama): Inter untuk teks,
// Montserrat untuk heading (utilitas font-heading).
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Creator Portal — Squareclouds Studio",
  description: "Portal kreator Squareclouds Studio: pendapatan, payout, dan penjualan konten.",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function PortalLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${inter.variable} ${montserrat.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-surface-muted font-sans text-ink">
        <CustomScrollbar />
        {children}
      </body>
    </html>
  );
}
