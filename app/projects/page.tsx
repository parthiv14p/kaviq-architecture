import type { Metadata } from "next";
import { ProjectsArchive } from "@/components/ProjectsArchive";

export const metadata: Metadata = {
  title: "Projects",
  description: "Filterable archive of KaviQ architectural projects across residential, institutional, interior, and hospitality typologies.",
  alternates: { canonical: "/projects" },
};

export default function Page() {
  return <ProjectsArchive />;
}
