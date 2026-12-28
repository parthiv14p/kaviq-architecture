import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Shell } from "@/components/Shell";
import { studio } from "@/lib/content";
import { CALM_SCRIPT } from "@/lib/calm";
import { OG_IMAGE_PATH, SITE_URL } from "@/lib/site";
import "./globals.css";

const title = { default: `${studio.name}, architecture and spatial design`, template: `%s, ${studio.name}` };
const description = "A contemporary architectural practice shaping meaningful spaces through light, material and context.";
const ogImage = `${SITE_URL}${OG_IMAGE_PATH}`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title,
  description,
  icons: { icon: "/icon.svg", apple: "/img/icon-512.png" },
  openGraph: {
    type: "website",
    siteName: studio.name,
    url: SITE_URL,
    title: title.default,
    description,
    images: [
      {
        url: ogImage,
        secureUrl: ogImage,
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: "KaviQ Architecture — KaviQ House",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: title.default,
    description,
    images: [ogImage],
  },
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
