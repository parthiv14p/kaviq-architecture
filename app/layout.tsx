import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Shell } from "@/components/Shell";
import { studio } from "@/lib/content";
import { CALM_SCRIPT } from "@/lib/calm";
import "./globals.css";

const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://kaviqarchitecture.vercel.app";
export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: `${studio.name}, architecture and spatial design`, template: `%s, ${studio.name}` },
  description: "A contemporary architectural practice shaping meaningful spaces through light, material and context.",
  icons: { icon: "/icon.svg", apple: "/img/icon-512.png" },
  openGraph: { type: "website", siteName: studio.name, images: [{ url: "/img/og.jpg", width: 1200, height: 630, alt: "KaviQ Architecture — KaviQ House" }] },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#F4F1EA", width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: CALM_SCRIPT }} /><link rel="preload" href="/fonts/manrope-latin-wght-normal.woff2" as="font" type="font/woff2" crossOrigin="" /></head>
      <body><Shell>{children}</Shell></body>
    </html>
  );
}
