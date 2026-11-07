import type { Metadata } from "next";
import { Inter, Montserrat } from "next/font/google";
import "../globals.css";
import { CustomScrollbar } from "@/components/CustomScrollbar";

// Font sama dengan landing & portal: Inter (teks) + Montserrat (heading).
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
  title: "Website CMS — Squareclouds Studio",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function CMSLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${inter.variable} ${montserrat.variable} antialiased`}>
      <body className="bg-surface-muted font-sans text-ink">
        <CustomScrollbar />
        {children}
      </body>
    </html>
  );
}
