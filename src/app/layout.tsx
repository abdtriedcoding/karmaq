import type { Metadata, Viewport } from "next";
import { Libre_Franklin } from "next/font/google";
import type { ReactNode } from "react";
import { PwaRegister } from "@/components/pwa-register";
import "./globals.css";

const franklin = Libre_Franklin({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-franklin",
  display: "swap",
});

export const metadata: Metadata = {
  title: "KarmaQ — cohort Q&A with trust",
  description:
    "Reddit-style Q&A for private cohorts: voted, solved answers and karma for helpful members.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "KarmaQ",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#1c5b40",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={franklin.variable}>
      <body className="min-h-screen antialiased">
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
