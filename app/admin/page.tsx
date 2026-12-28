import type { Metadata } from "next";
import { AdminStudio } from "@/components/AdminStudio";
import { getIntegrationReadiness, getProjects } from "@/lib/cms";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Studio CMS & Readiness",
  robots: { index: false },
};

export default async function Page() {
  const { items, source } = await getProjects();
  return <AdminStudio initialProjects={items} source={source} readiness={getIntegrationReadiness()} />;
}
