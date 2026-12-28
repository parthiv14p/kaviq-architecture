import type { Metadata } from "next";
import { Home } from "@/components/Home";
import { studio } from "@/lib/content";
export const metadata: Metadata = { alternates: { canonical: "/" } };
export default function Page() {
  // add address, telephone and url here once the studio's details are confirmed
  const data = { "@context": "https://schema.org", "@type": "ProfessionalService", name: studio.name, description: studio.about };
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} /><Home /></>;
}
