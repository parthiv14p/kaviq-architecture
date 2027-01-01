import type { Metadata } from "next";
import { Home } from "@/components/Home";
import { BRAND } from "@/lib/brand";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Page() {
  const data = BRAND.conceptNote ? {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: BRAND.fullName,
    url: SITE_URL,
    description: BRAND.about,
  } : {
    "@context": "https://schema.org",
    "@type": "ArchitecturalDesignService",
    name: BRAND.legalName,
    url: SITE_URL,
    email: BRAND.email,
    description: BRAND.about,
    address: {
      "@type": "PostalAddress",
      streetAddress: BRAND.address,
      addressLocality: BRAND.locationSummary,
    },
    sameAs: [BRAND.instagram, BRAND.linkedin, BRAND.website].filter(Boolean),
    knowsAbout: ["Architectural Design", "Interior Architecture", "Residential Architecture", "Master Planning", "3D Visualisation"],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
      <Home />
    </>
  );
}
