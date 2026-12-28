import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import Script from "next/script";
import type { ReactNode } from "react";
import { Shell } from "@/components/Shell";
import { BRAND } from "@/lib/brand";
import { studio } from "@/lib/content";
import { CALM_SCRIPT } from "@/lib/calm";
import { OG_IMAGE_PATH, SITE_URL } from "@/lib/site";
import "./globals.css";

const title = { default: `${studio.name}, architecture and spatial design`, template: `%s, ${studio.name}` };
const description = BRAND.about;
const ogImage = `${SITE_URL}${OG_IMAGE_PATH}`;
const gaId = process.env.NEXT_PUBLIC_GA_ID;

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
        alt: BRAND.featured.ogAlt,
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
      <head>
        <script dangerouslySetInnerHTML={{ __html: CALM_SCRIPT }} />
        <link rel="preload" href="/fonts/manrope-latin-wght-normal.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body>
        <Shell>{children}</Shell>
        <Analytics />
        {gaId && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
